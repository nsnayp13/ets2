import { Injectable, Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import axios, { AxiosInstance } from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { SocksProxyAgent } from 'socks-proxy-agent';
import {
	ChatGptMessage,
	ChatGptResponse,
	ChatGptRequest,
	ChatGptServiceOptions,
	ChatGptTool,
	ChatGptToolCall,
	ChatGpt5Request,
} from './chatgpt.interface';
import FormData from 'form-data';

@Injectable()
export class ChatGptService {
	private readonly logger = new Logger(ChatGptService.name);
	private http: AxiosInstance;
	private httpGpt5: AxiosInstance; // Отдельный клиент для GPT-5 с увеличенными таймаутами

	constructor(private readonly coreConfig: CoreConfig) {
		const agent = this.buildProxyAgent(this.coreConfig.proxyAddress);
		const agentGpt5 = this.buildProxyAgentForLongRequests(this.coreConfig.proxyAddress);

		if (this.coreConfig.proxyAddress) {
			this.logger.log(
				`Using proxy: ${this.coreConfig.proxyAddress.replace(/:[^:@]+@/, ':***@')}`,
			);
		}

		this.http = axios.create({
			baseURL: 'https://api.openai.com/v1',
			httpsAgent: agent,
			proxy: false,
			headers: {
				Authorization: `Bearer ${this.coreConfig.chatgptToken}`,
				'Content-Type': 'application/json',
			},
			timeout: 120_000, // Увеличен до 120 секунд для SOCKS5 прокси
		});

		// Отдельный HTTP клиент для GPT-5 с увеличенными таймаутами
		this.httpGpt5 = axios.create({
			baseURL: 'https://api.openai.com/v1',
			httpsAgent: agentGpt5,
			proxy: false,
			headers: {
				Authorization: `Bearer ${this.coreConfig.chatgptToken}`,
				'Content-Type': 'application/json',
			},
			timeout: 600_000, // 10 минут для GPT-5 запросов
		});
	}

	private buildProxyAgent(address: string | undefined) {
		if (!address) return undefined;
		const lower = address.toLowerCase();
		if (lower.startsWith('socks5://') || lower.startsWith('socks://')) {
			// Настройки для SOCKS5 с увеличенным timeout
			return new SocksProxyAgent(address, {
				timeout: 60000, // 60 секунд для установки соединения через SOCKS5
			});
		}
		// http:// или https://
		return new HttpsProxyAgent(address, {
			timeout: 60000,
		});
	}

	/**
	 * Создает прокси-агент с увеличенными таймаутами для длительных запросов (GPT-5)
	 */
	private buildProxyAgentForLongRequests(address: string | undefined) {
		if (!address) return undefined;
		const lower = address.toLowerCase();
		if (lower.startsWith('socks5://') || lower.startsWith('socks://')) {
			// Увеличенный таймаут для SOCKS5 прокси для GPT-5 (10 минут)
			return new SocksProxyAgent(address, {
				timeout: 600_000, // 10 минут для установки соединения через SOCKS5
			});
		}
		// http:// или https://
		return new HttpsProxyAgent(address, {
			timeout: 600_000, // 10 минут для HTTP прокси
		});
	}

	/**
	 * Отправляет сообщения в ChatGPT и возвращает ответ
	 * @param messages Массив сообщений для отправки
	 * @param options Дополнительные опции для запроса
	 * @returns Ответ от ChatGPT
	 */
	async sendMessage(
		messages: ChatGptMessage[],
		options: ChatGptServiceOptions = {},
	): Promise<string> {
		const request: ChatGptRequest = {
			model: 'gpt-4o-mini',
			messages,
			temperature: 0.2,
			...options,
		};

		try {
			this.logger.debug(`Sending request to ChatGPT with ${messages.length} messages`);
			const response = await this.http.post<ChatGptResponse>('/chat/completions', request);

			const content = response.data?.choices?.[0]?.message?.content ?? '';
			this.logger.debug(`Received response from ChatGPT: ${content.length} characters`);

			return content;
		} catch (error) {
			const errorMsg = `ChatGPT request failed: ${(error as Error).message}`;
			this.logger.error(errorMsg);
			throw new Error(errorMsg);
		}
	}

	/**
	 * Отправляет сообщения в ChatGPT с ожиданием JSON ответа
	 * @param messages Массив сообщений для отправки
	 * @param options Дополнительные опции для запроса
	 * @returns Распарсенный JSON ответ от ChatGPT
	 */
	async sendMessageForJson<T = any>(
		messages: ChatGptMessage[],
		options: ChatGptServiceOptions = {},
	): Promise<T> {
		const request: ChatGptRequest = {
			model: 'gpt-4o-mini',
			messages,
			temperature: 0.2,
			...options,
			response_format: { type: 'json_object' },
		};

		const content = await this.sendMessage(messages, request);

		try {
			return JSON.parse(content) as T;
		} catch (parseError) {
			const errorMsg = `Failed to parse ChatGPT JSON response: ${(parseError as Error).message}`;
			this.logger.error(errorMsg, { content });
			throw new Error(errorMsg);
		}
	}

	/**
	 * Отправляет сообщения в ChatGPT с поддержкой function calling (tools)
	 * @param messages Массив сообщений для отправки
	 * @param tools Массив доступных tools (functions)
	 * @param options Дополнительные опции для запроса
	 * @returns Ответ от ChatGPT с возможными tool calls
	 */
	async sendMessageWithTools(
		messages: ChatGptMessage[],
		tools: ChatGptTool[],
		options: ChatGptServiceOptions = {},
	): Promise<{ content: string | null; toolCalls?: ChatGptToolCall[]; finishReason: string }> {
		const request: ChatGptRequest = {
			model: 'gpt-4o-mini',
			messages,
			temperature: 0.2,
			tools,
			tool_choice: 'auto',
			...options,
		};

		try {
			this.logger.debug(
				`Sending request to ChatGPT with ${messages.length} messages and ${tools.length} tools`,
			);
			const response = await this.http.post<ChatGptResponse>('/chat/completions', request);

			const choice = response.data?.choices?.[0];
			const content = choice?.message?.content ?? null;
			const toolCalls = choice?.message?.tool_calls;
			const finishReason = choice?.finish_reason;

			if (toolCalls && toolCalls.length > 0) {
				this.logger.debug(
					`ChatGPT requested ${toolCalls.length} tool calls: ${toolCalls.map(t => t.function.name).join(', ')}`,
				);
			}

			return { content, toolCalls, finishReason };
		} catch (error) {
			const errorMsg = `ChatGPT request with tools failed: ${(error as Error).message}`;
			this.logger.error(errorMsg);
			throw new Error(errorMsg);
		}
	}

	/**
	 * Транскрипция аудио в текст через OpenAI Whisper API
	 * @param audioBuffer Буфер с аудио данными
	 * @param format Формат аудио (mp3, wav, ogg, webm)
	 * @returns Транскрибированный текст
	 */
	async transcribeAudio(audioBuffer: Buffer, format: string): Promise<string> {
		try {
			this.logger.debug(
				`Transcribing audio (format: ${format}, size: ${audioBuffer.length} bytes)`,
			);

			const formData = new FormData();
			formData.append('file', audioBuffer, {
				filename: `audio.${format}`,
				contentType: `audio/${format}`,
			});
			formData.append('model', 'whisper-1');
			formData.append('language', 'ru'); // Русский язык для лучшего распознавания

			const response = await this.http.post<{ text: string }>(
				'/audio/transcriptions',
				formData,
				{
					headers: {
						...formData.getHeaders(),
						Authorization: `Bearer ${this.coreConfig.chatgptToken}`,
					},
					timeout: 60_000, // 60 секунд для транскрипции
				},
			);

			const text = response.data?.text ?? '';
			this.logger.debug(`Transcription completed: ${text.length} characters`);

			return text;
		} catch (error) {
			const errorMsg = `Audio transcription failed: ${(error as Error).message}`;
			this.logger.error(errorMsg);
			throw new Error(errorMsg);
		}
	}

	/**
	 * Постобработка транскрибации через GPT-4 mini для исправления артикулов и номеров
	 * Исправляет разбитые артикулы (например, "13, 15, 20, 20, 30, 7" → "1315202037")
	 * и названия брендов, но не меняет формат и структуру сообщения
	 * @param transcribedText Транскрибированный текст от Whisper
	 * @returns Исправленный текст с объединенными артикулами и исправленными брендами
	 */
	async postProcessTranscription(transcribedText: string): Promise<string> {
		if (!transcribedText || transcribedText.trim().length === 0) {
			return transcribedText;
		}

		try {
			this.logger.debug(
				`Post-processing transcription (length: ${transcribedText.length} characters)`,
			);

			const messages: ChatGptMessage[] = [
				{
					role: 'system',
					content: `Ты помощник для постобработки транскрибации аудио сообщений. 
Твоя задача - исправить артикулы и номера запчастей, которые были неправильно разбиты при транскрибации.

ПРАВИЛА:
1. НЕ изменяй сообщение полностью - сохраняй его формат и структуру
2. Если встречаешь последовательности чисел, разделенных запятыми или пробелами (например, "13, 15, 20, 20, 30, 7"), которые скорее всего являются артикулом запчасти, объедини их в одно число (например, "1315202037")
3. Исправляй названия брендов запчастей, если они указаны неправильно (например, ZF, Euroricambi, CEI и другие производители)
4. НЕ меняй остальной текст сообщения
5. НЕ добавляй и не удаляй слова, кроме исправления артикулов и брендов
6. Сохраняй пунктуацию и структуру предложений

Примеры:
- "13, 15, 20, 20, 30, 7" → "1315202037"
- "артикул 1, 2, 3, 4, 5" → "артикул 12345"
- "ZF артикул 13, 15, 20" → "ZF артикул 131520"
- "Еврорикамби номер 1, 2, 3" → "Euroricambi номер 123"

Верни исправленный текст БЕЗ дополнительных комментариев.`,
					tool_calls: undefined,
				},
				{
					role: 'user',
					content: transcribedText,
					tool_calls: undefined,
				},
			];

			const request: ChatGptRequest = {
				model: 'gpt-4o-mini',
				messages,
				temperature: 0.1, // Низкая температура для точности
				max_tokens: Math.max(transcribedText.length * 2, 1000), // Достаточно токенов для ответа
			};

			const response = await this.http.post<ChatGptResponse>('/chat/completions', request);
			const correctedText = response.data?.choices?.[0]?.message?.content ?? transcribedText;

			this.logger.debug(
				`Post-processing completed: ${correctedText.length} characters (original: ${transcribedText.length})`,
			);

			return correctedText.trim();
		} catch (error) {
			// В случае ошибки возвращаем оригинальный текст
			this.logger.warn(
				`Post-processing failed, returning original text: ${(error as Error).message}`,
			);
			return transcribedText;
		}
	}

	/**
	 * Анализ изображения для извлечения информации о товарах (артикулы, количество)
	 * @param imageBuffer Буфер с изображением
	 * @returns Массив товаров с артикулами, брендами и количеством
	 */
	async analyzeImageForProducts(
		imageBuffer: Buffer,
	): Promise<{ products: Array<{ article: string; brand?: string; quantity?: number }> }> {
		try {
			this.logger.debug(`Analyzing image for products (size: ${imageBuffer.length} bytes)`);

			// Кодируем изображение в base64
			const base64Image = imageBuffer.toString('base64');
			const imageUrl = `data:image/jpeg;base64,${base64Image}`;

			const messages: ChatGptMessage[] = [
				{
					role: 'system',
					content: `Ты помощник для распознавания товаров на изображениях. 
Твоя задача - найти артикулы товаров (запчастей) и их количество на изображении.
Возвращай ТОЛЬКО JSON в формате: {"products": [{"article": "string", "brand": "string", "quantity": number}]}
Если количество не указано, используй 1. Если бренд не указан, не включай это поле.

ВАЖНО: Все артикулы нужно писать БЕЗ точек и запятых. Например, если на изображении артикул "123.456" или "123,456", нужно вернуть "123456".`,
					tool_calls: undefined,
				},
				{
					role: 'user',
					content: null,
					tool_calls: undefined,
				},
			];

			// Используем gpt-4o или gpt-4-vision-preview для анализа изображений
			const request = {
				model: 'gpt-4o',
				messages: [
					{
						role: 'system',
						content: messages[0].content,
					},
					{
						role: 'user',
						content: [
							{
								type: 'text',
								text: 'Найди все артикулы товаров (запчастей) на этом изображении. Если есть таблица, извлеки артикул, бренд и количество для каждого товара. Верни результат в JSON формате.',
							},
							{
								type: 'image_url',
								image_url: {
									url: imageUrl,
									detail: 'high',
								},
							},
						],
					},
				],
				response_format: { type: 'json_object' },
				temperature: 0.1,
				max_tokens: 1000,
			};

			const response = await this.http.post<ChatGptResponse>('/chat/completions', request);
			const content = response.data?.choices?.[0]?.message?.content ?? '{"products": []}';

			this.logger.debug(`Image analysis completed: ${content}`);

			const result = JSON.parse(content);
			return result as {
				products: Array<{ article: string; brand?: string; quantity?: number }>;
			};
		} catch (error) {
			const errorMsg = `Image analysis failed: ${(error as Error).message}`;
			this.logger.error(errorMsg);
			throw new Error(errorMsg);
		}
	}

	/**
	 * Отправляет запрос к GPT-5 (специальный метод для GPT-5 API)
	 * Использует правильный формат запроса для GPT-5 моделей (как в learnKa)
	 * @param messages Массив сообщений для отправки
	 * @param options Опции для запроса GPT-5
	 * @returns Ответ от GPT-5
	 */
	async sendMessageGpt5(
		messages: ChatGptMessage[],
		options: Partial<ChatGpt5Request> = {},
	): Promise<string> {
		// GPT-5 использует простой формат без reasoning/verbosity (как в learnKa)
		const request: ChatGpt5Request = {
			model: options.model || 'gpt-5',
			messages,
			response_format: options.response_format,
			max_completion_tokens: options.max_completion_tokens,
			// temperature не указываем для GPT-5 (используется значение по умолчанию 1)
		};

		try {
			this.logger.debug(`Sending request to GPT-5 with ${messages.length} messages`);
			this.logger.debug(
				`GPT-5 request: ${JSON.stringify({ model: request.model, max_completion_tokens: request.max_completion_tokens }, null, 2)}`,
			);

			// Используем отдельный HTTP клиент с увеличенными таймаутами для прокси и запроса
			const response = await this.httpGpt5.post<ChatGptResponse>(
				'/chat/completions',
				request,
			);

			const content = response.data?.choices?.[0]?.message?.content ?? '';
			this.logger.debug(`Received response from GPT-5: ${content.length} characters`);

			return content;
		} catch (error: any) {
			const errorMessage =
				error?.response?.data?.message || error?.message || 'Unknown error';
			const errorCode = error?.response?.data?.code || error?.response?.status || 'N/A';
			const errorType = error?.response?.data?.type || 'N/A';
			const fullErrorData = error?.response?.data || {};

			this.logger.error(`GPT-5 request failed: ${errorMessage}`);
			this.logger.error(`Error code: ${errorCode}, Type: ${errorType}`);
			this.logger.error(`Full error data: ${JSON.stringify(fullErrorData, null, 2)}`);

			throw new Error(`GPT-5 request failed: ${errorMessage}`);
		}
	}
}
