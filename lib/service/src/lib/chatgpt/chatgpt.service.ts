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
} from './chatgpt.interface';

@Injectable()
export class ChatGptService {
	private readonly logger = new Logger(ChatGptService.name);
	private http: AxiosInstance;

	constructor(private readonly coreConfig: CoreConfig) {
		const agent = this.buildProxyAgent(this.coreConfig.proxyAddress);
		this.http = axios.create({
			baseURL: 'https://api.openai.com/v1',
			httpsAgent: agent,
			proxy: false,
			headers: {
				Authorization: `Bearer ${this.coreConfig.chatgptToken}`,
				'Content-Type': 'application/json',
			},
			timeout: 30_000,
		});
	}

	private buildProxyAgent(address: string | undefined) {
		if (!address) return undefined;
		const lower = address.toLowerCase();
		if (lower.startsWith('socks5://') || lower.startsWith('socks://')) {
			return new SocksProxyAgent(address);
		}
		// http:// или https://
		return new HttpsProxyAgent(address);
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
}
