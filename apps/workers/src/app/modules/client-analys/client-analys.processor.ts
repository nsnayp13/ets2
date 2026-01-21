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

			// Получаем полную информацию о клиенте с account, potential, контрагентами и менеджером
			await this.em.populate(clientAnalys, [
				'client',
				'client.clientAccounts',
				'client.clientAccounts.account',
				'client.clientContractors',
				'client.clientContractors.contractor',
				'client.responsible',
			]);
			const client = clientAnalys.client;
			// Берем первый активный account или первый доступный
			const account = client.clientAccounts?.getItems()?.[0]?.account;
			const accountActive = account?.active ?? null;
			const clientPotential = client.potential ?? null;
			// Менеджер клиента
			const responsible = client.responsible;
			const managerName = responsible
				? `${responsible.name || ''} ${responsible.lastName || ''}`.trim() || 'Не указано'
				: 'Не назначен';
			// Контрагенты клиента (наличие карточки клиента)
			const contractors = client.clientContractors?.getItems() || [];
			const hasContractors = contractors.length > 0;
			const contractorsInfo = contractors.map(cc => ({
				title: cc.contractor?.title || 'Без названия',
				inn: cc.contractor?.inn || null,
			}));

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
			const currentDate = new Date();
			const prompt = this.buildAnalysisPrompt(
				events,
				currentDate,
				accountActive,
				clientPotential,
				hasContractors,
				contractorsInfo,
				managerName,
			);

			// Шаг 5: Отправляем запрос к GPT-5
			const analysisResult = await this.chatGptService.sendMessageGpt5(
				[
					{
						role: 'system',
						content:
							'Ты эксперт по анализу взаимодействия менеджеров с клиентами. Твоя задача - проанализировать историю взаимодействия на основе регламента работы менеджера по продажам и дать оценку по 12-балльной шкале. ВАЖНО: Верни ответ ТОЛЬКО в формате JSON без дополнительных комментариев.',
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

			// Проверяем, что ответ не пустой
			if (!analysisResult || analysisResult.trim().length === 0) {
				this.logger.error(
					`GPT-5 вернул пустой ответ для clientAnalysId=${clientAnalysId}. Ожидался JSON объект.`,
				);
				throw new Error('GPT-5 вернул пустой ответ. Ожидался JSON объект.');
			}

			this.logger.debug(
				`GPT-5 response length: ${analysisResult.length} characters for clientAnalysId=${clientAnalysId}`,
			);

			// Парсим JSON результат
			let parsedResult: {
				goodPoints?: string[];
				badPoints?: string[];
				nextSteps?: Array<{ task: string; date: string }>;
				scope?: number;
			} = {};
			let scope: number | null = null;

			try {
				parsedResult = JSON.parse(analysisResult);
				scope = parsedResult.scope ?? null;
				this.logger.debug(
					`Successfully parsed JSON response. Scope: ${scope}, goodPoints: ${parsedResult.goodPoints?.length || 0}, badPoints: ${parsedResult.badPoints?.length || 0}, nextSteps: ${parsedResult.nextSteps?.length || 0}`,
				);
			} catch (parseError) {
				this.logger.error(
					`Failed to parse GPT-5 JSON response for clientAnalysId=${clientAnalysId}. Response: ${analysisResult.substring(0, 200)}... Error: ${parseError}`,
				);
				// Fallback: пытаемся извлечь оценку из текста, если JSON невалидный
				const scopeMatch = analysisResult.match(/оценка[:\s]+(\d+)/i);
				scope = scopeMatch ? parseInt(scopeMatch[1], 10) : null;

				// Если не удалось извлечь оценку и JSON невалидный - это критическая ошибка
				if (scope === null) {
					throw new Error(
						`Не удалось распарсить JSON ответ от GPT-5 и извлечь оценку. Ответ: ${analysisResult.substring(0, 500)}`,
					);
				}
			}

			// Шаг 6: Сохраняем результат
			await this.clientAnalysService.update({
				id: clientAnalysId,
				status: ClientAnalysStatus.COMPLETED,
				result: {
					goodPoints: parsedResult.goodPoints || [],
					badPoints: parsedResult.badPoints || [],
					nextSteps: parsedResult.nextSteps || [],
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
	private buildAnalysisPrompt(
		events: Array<{ type: string; date: Date; data: any }>,
		currentDate: Date,
		accountActive: boolean | null,
		clientPotential: number | null,
		hasContractors: boolean,
		contractorsInfo: Array<{ title: string; inn: string | null }>,
		managerName: string,
	): string {
		// Читаем регламент из файла
		const regulations = this.getRegulations();

		let prompt = `Проанализируй взаимодействие менеджера с клиентом на основе регламента работы менеджера по продажам и верни результат в формате JSON.\n\n`;

		prompt += `ТЕКУЩАЯ ДАТА: ${currentDate.toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })}\n\n`;

		prompt += `ИНФОРМАЦИЯ О КЛИЕНТЕ:\n`;
		prompt += `- Текущий менеджер клиента: ${managerName}\n`;
		prompt += `- Активная регистрация (account.active): ${accountActive === null ? 'неизвестно' : accountActive ? 'да' : 'нет'}\n`;
		prompt += `- Потенциал клиента (проставлен менеджером по итогам квалификации): ${clientPotential === null ? 'не проставлен' : `${clientPotential} руб/мес`}\n`;
		prompt += `- Наличие карточки клиента (связанные контрагенты): ${hasContractors ? 'есть' : 'нет'}\n`;
		if (hasContractors && contractorsInfo.length > 0) {
			prompt += `  Контрагенты:\n`;
			contractorsInfo.forEach((contractor, index) => {
				prompt += `    ${index + 1}. ${contractor.title}${contractor.inn ? ` (ИНН: ${contractor.inn})` : ''}\n`;
			});
		}
		prompt += `\n`;

		prompt += `РЕГЛАМЕНТ ВЗАИМОДЕЙСТВИЯ МЕНЕДЖЕРА ПО ПРОДАЖАМ:\n\n${regulations}\n\n`;

		prompt += `Структура JSON ответа:\n`;
		prompt += `{\n`;
		prompt += `  "goodPoints": ["что сделал хорошо 1", "что сделал хорошо 2", ...], // Массив положительных моментов работы менеджера на основе регламента\n`;
		prompt += `  "badPoints": ["что сделал плохо 1", "что сделал плохо 2", ...], // Массив отрицательных моментов работы менеджера на основе регламента\n`;
		prompt += `  "nextSteps": [\n`;
		prompt += `    { "task": "конкретная задача для перехода к следующему этапу", "date": "ДД.ММ.ГГГГ" }, // Первый важный следующий шаг с конкретной датой, основанный на текущем этапе клиента\n`;
		prompt += `    { "task": "конкретная задача для перехода к следующему этапу", "date": "ДД.ММ.ГГГГ" }  // Второй важный следующий шаг с конкретной датой, основанный на текущем этапе клиента\n`;
		prompt += `  ],\n`;
		prompt += `  "scope": число от 1 до 12 // Итоговая оценка по 12-балльной шкале\n`;
		prompt += `}\n\n`;
		prompt += `ВАЖНО для nextSteps (задачи "Что сделать"):\n`;
		prompt += `- Задачи должны описывать ЛОГИКУ КОММУНИКАЦИИ - что нужно сделать менеджеру и ДЛЯ ЧЕГО\n`;
		prompt += `- НЕ указывай технические детали (как именно отправить, через какую систему и т.д.)\n`;
		prompt += `- Указывай СУТЬ КОММУНИКАЦИИ - что сказать клиенту, какую информацию получить, какую цель преследовать\n`;
		prompt += `- Задачи должны быть направлены на переход к следующему этапу из регламента\n`;
		prompt += `- Задачи должны быть АКТУАЛЬНЫМИ - основанными на:\n`;
		prompt += `  * Что менеджер не сделал (пропущенные шаги, невыполненные действия из регламента)\n`;
		prompt += `  * Что предполагают последние события (на основе хронологии взаимодействия)\n`;
		prompt += `  * Что нужно сделать для перехода на следующий этап взаимодействия\n`;
		prompt += `- Даты должны быть реалистичными и учитывать текущую ситуацию клиента\n`;
		prompt += `- Примеры задач (логика коммуникации, а не технические детали):\n`;
		prompt += `  * "Выяснить у клиента объем закупок и тип бизнеса, чтобы оценить потенциал и перейти к этапу квалификации" (для перехода Этап 1→2)\n`;
		prompt += `  * "Обсудить с клиентом условия договора и заинтересовать подписанием, чтобы зафиксировать намерение работать" (для перехода Этап 2→3)\n`;
		prompt += `  * "Выяснить потребность клиента в запчастях и предложить комплексное решение, чтобы довести до первого заказа" (для перехода Этап 3→4)\n`;
		prompt += `  * "Узнать у клиента впечатления от первого заказа и качество товара, чтобы получить обратную связь и укрепить доверие" (для перехода Этап 4→5)\n`;
		prompt += `  * "Напомнить клиенту о себе и предложить помощь в подборе запчастей, чтобы инициировать диалог на основе его потребностей" (для перехода Этап 5→6)\n`;
		prompt += `  * "Предложить клиенту второй заказ на основе истории взаимодействия, подчеркнув преимущества работы с нами, чтобы закрепить сотрудничество" (для перехода Этап 6→7)\n\n`;

		prompt += `ВАЖНО:\n`;
		prompt += `- Оценивай работу менеджера строго на основе регламента\n`;
		prompt += `- Учитывай сроки событий и текущую дату при анализе\n`;
		prompt += `- Оценивай соответствие работы менеджера этапам взаимодействия с клиентом из регламента\n`;
		prompt += `- Учитывай планирование шагов и фиксацию договоренностей со сроками\n\n`;

		prompt += `ОПРЕДЕЛЕНИЕ ЭТАПА КЛИЕНТА И СЛЕДУЮЩИХ ШАГОВ:\n`;
		prompt += `1. Проанализируй историю взаимодействия и определи текущий этап клиента (Этап 1-7 из регламента)\n`;
		prompt += `2. Определи, какой следующий этап должен быть достигнут\n`;
		prompt += `3. Предложи 2 самых важных следующих шага, которые направлены на переход к следующему этапу:\n`;
		prompt += `   - Шаги должны описывать ЛОГИКУ КОММУНИКАЦИИ (что сказать клиенту, какую информацию получить, какую цель преследовать)\n`;
		prompt += `   - Шаги должны быть АКТУАЛЬНЫМИ - основанными на том, что менеджер не сделал и что предполагают последние события\n`;
		prompt += `   - НЕ указывай технические детали (как отправить, через какую систему), только суть коммуникации\n`;
		prompt += `4. Установи адекватные сроки для каждого шага:\n`;
		prompt += `   - Учитывай текущую дату и актуальную ситуацию\n`;
		prompt += `   - Учитывай типичные сроки для каждого этапа:\n`;
		prompt += `     * Этап 1→2 (Знакомство→Квалифицирован): 1-3 дня\n`;
		prompt += `     * Этап 2→3 (Квалифицирован→Договор): 3-7 дней (если клиент с потребностью), 7-14 дней (если холодный обзвон)\n`;
		prompt += `     * Этап 3→4 (Договор→Заказ): 1-5 дней (если договор подписан)\n`;
		prompt += `     * Этап 4→5 (Заказ→Обратная связь): сразу после получения заказа клиентом (1-3 дня после доставки)\n`;
		prompt += `     * Этап 5→6 (Обратная связь→Ожидание/Инициация): 3-7 дней\n`;
		prompt += `     * Этап 6→7 (Ожидание→Второй заказ): зависит от периодичности заказов клиента (7-30 дней)\n`;
		prompt += `   - Если клиент долго не отвечает или нет активности - увеличивай сроки\n`;
		prompt += `   - Если клиент активен и заинтересован - сокращай сроки\n`;
		prompt += `5. Формат даты: ДД.ММ.ГГГГ (например, 25.12.2024)\n\n`;

		prompt += `Хронология взаимодействия:\n\n`;

		for (const event of events) {
			const dateStr = event.date.toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
			const daysAgo = Math.floor(
				(currentDate.getTime() - event.date.getTime()) / (1000 * 60 * 60 * 24),
			);
			if (event.type === 'call') {
				prompt += `[${dateStr}] (${daysAgo} дней назад) Звонок (${
					event.data.incoming ? 'входящий' : 'исходящий'
				}, длительность: ${event.data.duration || 0} сек)\n`;
				if (event.data.user) {
					prompt += `Менеджер: ${event.data.user.name}\n`;
				}
				if (event.data.transcribe) {
					prompt += `Транскрибация: ${event.data.transcribe}\n`;
				}
				prompt += `\n`;
			} else if (event.type === 'realization') {
				prompt += `[${dateStr}] (${daysAgo} дней назад) Реализация: ${
					event.data.docName || 'Без названия'
				}\n`;
				if (event.data.author) {
					prompt += `Автор: ${event.data.author.name}\n`;
				}
				if (event.data.department) {
					prompt += `Отдел: ${event.data.department.name}\n`;
				}
				prompt += `\n`;
			}
		}

		prompt += `\nПроанализируй взаимодействие на основе регламента и верни результат в указанном JSON формате. Оценка должна быть от 1 до 12.`;

		return prompt;
	}

	/**
	 * Возвращает текст регламента
	 */
	private getRegulations(): string {
		// Регламент взаимодействия менеджера по продажам
		return `# Регламент взаимодействия менеджера по продажам

## 3. Процессы работы с клиентами

### 3.1. Этапы взаимодействия с клиентом

Все этапы направлены на подтверждение намерений клиента работать с нами. **Важно:** на первых этапах планировать дальнейшие шаги и четко фиксировать время и договоренности со сроками.

**Этап 1. Новый (Знакомство):**
- Первое взаимодействие с клиентом
- Выявление информации друг о друге
- На этом этапе менеджер должен:
  - Выяснить про клиента максимально возможную информацию
  - Выявить потребность клиента
  - Презентовать компанию ETSGroup (преимущества, условия работы, торговые марки)

**Этап 2. Квалифицирован:**
- Мы выявили информацию о клиенте, его объеме, типе
- Можем проставить потенциал клиента
- **Потенциал** — сумма в рублях в месяц, как мы думаем, сколько может быть оборот между нашими компаниями
- Потенциал заносится в CRM систему (информация не видна клиенту)

**Этап 3. Договор либо ожидание потребности:**
- Зависит от того, кто кого нашел:
  **Если клиент имел потребность (клиент нашел нас):**
  - Скорее всего у него есть то, что он хочет купить
  - **Задача:** затянуть клиента в договор
  - Нужно довести до заключения договора и заказа
  **Если мы нашли клиента сами по холодному обзвону:**
  - Нужно интересоваться, есть ли что у клиента для нас, может что-то проценить
  - **Задача:** выявить потребность и периодически напоминать клиенту о себе

**Этап 4. Доведение до заказа:**
- Задача: довести клиента до первого заказа
- Если потребность была выявлена на предыдущих этапах, необходимо довести клиента до первого заказа

**Этап 5. Обратная связь по заказу:**
- После первого заказа необходимо получить обратную связь от клиента
- Выяснить качество товара, доставки, работы менеджера
- Решить возможные вопросы и проблемы

**Этап 6. Ожидание или инициация диалога:**
- Ждем клиента либо сами инициируем диалог
- Работа на основе данных о клиенте:
  - История заказов
  - Потенциал клиента
  - Тип клиента
  - Периодичность заказов

**Этап 7. Доведение до второго заказа:**
- Задача: довести клиента до второго заказа
- Закрепление сотрудничества
- Переход клиента в статус постоянного

**После прохождения всех этапов:**
После успешного прохождения этапов 1-7 клиент считается **постоянным** (не новым).

### 3.2. Начало работы с клиентом

**Процесс первого взаимодействия:**
При первом контакте с клиентом менеджер должен:
1. **Выяснить, кто есть клиент** — получить базовую информацию о клиенте
2. **Классифицировать клиента** — определить тип клиента (СТО, магазин автозапчастей, автопарк и т.д.)
3. **Оценить потенциал клиента** — задать вопросы для оценки:
   - Тип клиента
   - Объем закупок
   - Емкость клиента (потенциальный объем потребления)

**Приоритеты компании:**
- **Приоритетные клиенты:** СТО с потенциалом более 200 000 рублей
- Потенциал клиента — это примерная оценка менеджером потенциального объема закупок клиента

**Работа с CRM:**
- Менеджер **обязан** занести оценку потенциала клиента в CRM систему
- Информация о потенциале клиента **не видна клиенту** (внутренняя информация)
- На основе оценки потенциала определяется:
  - Уровень приоритета клиента
  - Интенсивность работы менеджера с клиентом
  - Насколько упорно менеджер должен вовлекать клиента в работу с компанией

**Заключение договора:**
- Для начала работы с компанией необходимо заключить договор
- Договор является обязательным условием для сотрудничества
- **Важно:** менеджер должен стремиться быстрее подписать договор с клиентом

**Принципы работы менеджера на основе данных о клиенте:**
- **Работа на основе данных** — менеджер должен строить свою работу на основе данных о клиенте (потенциал, тип, история взаимодействий)
- **Быстрое подписание договора** — стремиться к максимально быстрому заключению договора
- **Рассказывать о преимуществах** — активно рассказывать и объяснять клиенту преимущества работы с компанией:
  - Гибкость по цене
  - Более длительная гарантия на СТМ Wirksam
  - Возможность зарабатывать больше для СТО
  - Комплексные заявки с выгодными условиями
- **Особое внимание приоритетным клиентам** — для приоритетных клиентов (СТО с потенциалом более 200 000 рублей) необходимо:
  - Более активная работа
  - Более детальное объяснение преимуществ
  - Более быстрое подписание договора
  - Более персональный подход`;
	}
}
