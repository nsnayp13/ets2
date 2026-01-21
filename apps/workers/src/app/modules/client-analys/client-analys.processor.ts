import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	ClientAnalysService,
	ClientAnalysStatus,
	CallRepository,
	RealizationService,
	ChatGptService,
	WinterraAIService,
} from '@ets/service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Processor(BULL_QUEUES.CLIENT_ANALYS)
export class ClientAnalysProcessor extends WorkerHost {
	private logger = new Logger(ClientAnalysProcessor.name);

	constructor(
		private em: EntityManager,
		private clientAnalysService: ClientAnalysService,
		private callRepo: CallRepository,
		private realizationService: RealizationService,
		private chatGptService: ChatGptService,
		private winterraAIService: WinterraAIService,
		private httpService: HttpService,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		const { clientAnalysId } = job.data;

		this.logger.log(`Processing client analysis: clientAnalysId=${clientAnalysId}`);

		try {
			// Получаем запись анализа
			const clientAnalys = await this.clientAnalysService.findById(clientAnalysId);
			if (!clientAnalys) {
				throw new Error(`ClientAnalys with id ${clientAnalysId} not found`);
			}

			// Обновляем статус на PROCESSING
			await this.clientAnalysService.update({
				id: clientAnalysId,
				status: ClientAnalysStatus.PROCESSING,
			});

			const clientId = clientAnalys.client.id;

			// Шаг 1: Получаем все звонки без транскрибации
			const callsWithoutTranscription = await this.callRepo.find({
				client: { id: clientId },
				$or: [{ transcribe: null }, { transcribe: '' }],
				linkRecord: { $ne: null },
			});

			this.logger.log(
				`Found ${callsWithoutTranscription.length} calls without transcription for client ${clientId}`,
			);

			// Шаг 2: Транскрибируем звонки через ChatGPT Whisper
			for (const call of callsWithoutTranscription) {
				if (!call.linkRecord) {
					continue;
				}

				try {
					this.logger.log(`Transcribing call ${call.id}`);

					// Получаем URL аудио файла
					const audioUrl = this.winterraAIService.buildAudioUrl(
						call.linkRecord,
						call.providerId,
					);

					// Скачиваем аудио файл
					const audioResponse = await firstValueFrom(
						this.httpService.get(audioUrl, {
							responseType: 'arraybuffer',
							timeout: 120000,
						}),
					);
					const audioBuffer = Buffer.from(audioResponse.data);

					// Определяем формат файла из расширения
					const format = call.linkRecord.split('.').pop()?.toLowerCase() || 'mp3';

					// Транскрибируем через Whisper
					const transcription = await this.chatGptService.transcribeAudio(
						audioBuffer,
						format,
					);

					// Сохраняем транскрибацию в БД
					call.transcribe = transcription;
					await this.em.persistAndFlush(call);

					this.logger.log(
						`Transcription saved for call ${call.id}, length: ${transcription.length}`,
					);
				} catch (error) {
					this.logger.error(`Failed to transcribe call ${call.id}:`, error);
					// Продолжаем обработку других звонков
				}
			}

			// Шаг 3: Получаем все звонки и реализации в хронологическом порядке
			const allCalls = await this.callRepo.find(
				{ client: { id: clientId } },
				{ orderBy: { dateCreate: 'ASC' } },
			);
			await this.em.populate(allCalls, ['user']);

			const realizations = await this.realizationService.filter({
				clientIds: [clientId],
			});
			await this.em.populate(realizations, ['author', 'department']);

			// Формируем хронологический список событий
			const events: Array<{
				type: 'call' | 'realization';
				date: Date;
				data: any;
			}> = [];

			for (const call of allCalls) {
				if (call.dateCreate) {
					events.push({
						type: 'call',
						date: call.dateCreate,
						data: {
							id: call.id,
							duration: call.duration,
							incoming: call.incoming,
							transcribe: call.transcribe,
							user: call.user ? { id: call.user.id, name: call.user.name } : null,
						},
					});
				}
			}

			for (const realization of realizations) {
				if (realization.period) {
					events.push({
						type: 'realization',
						date: realization.period,
						data: {
							id: realization.id,
							docName: realization.docName,
							author: realization.author
								? { id: realization.author.id, name: realization.author.name }
								: null,
							department: realization.department
								? {
										id: realization.department.id,
										name: realization.department.title,
									}
								: null,
						},
					});
				}
			}

			// Сортируем по дате
			events.sort((a, b) => a.date.getTime() - b.date.getTime());

			// Шаг 4: Формируем промпт для GPT-5
			const prompt = this.buildAnalysisPrompt(events);

			// Шаг 5: Отправляем запрос к GPT-5
			const analysisResult = await this.chatGptService.sendMessageGpt5(
				[
					{
						role: 'system',
						content:
							'Ты эксперт по анализу взаимодействия менеджеров с клиентами. Твоя задача - проанализировать историю взаимодействия и дать оценку по 12-балльной шкале. ВАЖНО: Верни ответ ТОЛЬКО в формате JSON без дополнительных комментариев.',
					},
					{
						role: 'user',
						content: prompt,
					},
				],
				{
					model: 'gpt-5',
					max_completion_tokens: 5000, // Увеличено для детального анализа
					response_format: { type: 'json_object' }, // Требуем JSON формат
					// temperature не указываем для GPT-5 (используется значение по умолчанию 1)
				},
			);

			// Парсим JSON результат
			let parsedResult: {
				analysis?: string;
				scope?: number;
				goodPoints?: string[];
				badPoints?: string[];
				tasks?: string[];
			} = {};
			let scope: number | null = null;

			try {
				parsedResult = JSON.parse(analysisResult);
				scope = parsedResult.scope ?? null;
			} catch (parseError) {
				this.logger.warn(
					`Failed to parse GPT-5 JSON response, trying to extract scope from text: ${parseError}`,
				);
				// Fallback: пытаемся извлечь оценку из текста, если JSON невалидный
				const scopeMatch = analysisResult.match(/оценка[:\s]+(\d+)/i);
				scope = scopeMatch ? parseInt(scopeMatch[1], 10) : null;
				parsedResult.analysis = analysisResult;
			}

			// Шаг 6: Сохраняем результат
			await this.clientAnalysService.update({
				id: clientAnalysId,
				status: ClientAnalysStatus.COMPLETED,
				result: {
					analysis: parsedResult.analysis || analysisResult,
					goodPoints: parsedResult.goodPoints || [],
					badPoints: parsedResult.badPoints || [],
					tasks: parsedResult.tasks || [],
					eventsCount: events.length,
					callsCount: allCalls.length,
					realizationsCount: realizations.length,
				},
				scope: scope,
			});

			this.logger.log(
				`Client analysis completed: clientAnalysId=${clientAnalysId}, scope=${scope}`,
			);

			return {
				success: true,
				clientAnalysId,
				scope,
			};
		} catch (error) {
			this.logger.error(`Failed to process client analysis ${clientAnalysId}:`, error);

			// Обновляем статус на FAILED
			await this.clientAnalysService.update({
				id: clientAnalysId,
				status: ClientAnalysStatus.FAILED,
				result: {
					error: (error as Error).message,
				},
			});

			throw error;
		}
	}

	/**
	 * Формирует промпт для анализа взаимодействия
	 */
	private buildAnalysisPrompt(events: Array<{ type: string; date: Date; data: any }>): string {
		let prompt = `Проанализируй взаимодействие менеджера с клиентом и верни результат в формате JSON.\n\n`;
		prompt += `Структура JSON ответа:\n`;
		prompt += `{\n`;
		prompt += `  "analysis": "Детальный анализ взаимодействия менеджера с клиентом по пунктам",\n`;
		prompt += `  "scope": число от 1 до 12, // Итоговая оценка по 12-балльной шкале\n`;
		prompt += `  "goodPoints": ["что сделал хорошо 1", "что сделал хорошо 2", ...], // Массив положительных моментов\n`;
		prompt += `  "badPoints": ["что сделал плохо 1", "что сделал плохо 2", ...], // Массив отрицательных моментов\n`;
		prompt += `  "tasks": ["задача 1 для менеджера", "задача 2 для менеджера", ...] // Массив задач для менеджера\n`;
		prompt += `}\n\n`;
		prompt += `Хронология взаимодействия:\n\n`;

		for (const event of events) {
			const dateStr = event.date.toLocaleString('ru-RU');
			if (event.type === 'call') {
				prompt += `[${dateStr}] Звонок (${event.data.incoming ? 'входящий' : 'исходящий'}, длительность: ${event.data.duration || 0} сек)\n`;
				if (event.data.user) {
					prompt += `Менеджер: ${event.data.user.name}\n`;
				}
				if (event.data.transcribe) {
					prompt += `Транскрибация: ${event.data.transcribe}\n`;
				}
				prompt += `\n`;
			} else if (event.type === 'realization') {
				prompt += `[${dateStr}] Реализация: ${event.data.docName || 'Без названия'}\n`;
				if (event.data.author) {
					prompt += `Автор: ${event.data.author.name}\n`;
				}
				if (event.data.department) {
					prompt += `Отдел: ${event.data.department.name}\n`;
				}
				prompt += `\n`;
			}
		}

		prompt += `\nПроанализируй взаимодействие и верни результат в указанном JSON формате. Оценка должна быть от 1 до 12.`;

		return prompt;
	}
}
