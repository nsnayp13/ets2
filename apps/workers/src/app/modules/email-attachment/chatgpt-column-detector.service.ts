import { Injectable, Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import axios, { AxiosInstance } from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { SocksProxyAgent } from 'socks-proxy-agent';

export type ColumnIndexes = {
	article: number;
	brand: number;
	name: number;
	qty: number;
	price: number;
};

export type ColumnDetectionResult = {
	indexes: ColumnIndexes;
	error?: string;
	prompt?: string;
};

@Injectable()
export class ChatGptColumnDetectorService {
	private readonly logger = new Logger(ChatGptColumnDetectorService.name);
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
			// таймаут на всякий случай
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

	async detectIndexes(
		sampleCsvContent: string,
		previousFailures?: ReadonlyArray<ColumnIndexes>,
	): Promise<ColumnDetectionResult> {
		const system =
			'Ты помощник по точному распознаванию колонок CSV. Верни ТОЛЬКО JSON с индексами столбцов: {"article":number,"brand":number,"name":number,"qty":number,"price":number}. Индексы нумеруются с 0. Без комментариев.';
		const user =
			'В CSV файле находится список автозапчастей от поставщиков. Определить нужно артикул, бренд, название детали, количество, цену.' +
			'Определи точные индексы колонок по образцу CSV (разделитель ";"). Запятая не является разделителем. Возвращайся к другим индексам, если ранее предложенные оказались неверными.' +
			' Если передан список нерабочих наборов индексов, не предлагай их снова.' +
			' CSV:\n' +
			sampleCsvContent +
			(previousFailures && previousFailures.length > 0
				? '\nУже предлагались и оказались неверными такие наборы индексов (не повторяй их): ' +
					previousFailures
						.map(p =>
							JSON.stringify({
								article: p.article,
								brand: p.brand,
								name: p.name,
								qty: p.qty,
								price: p.price,
							}),
						)
						.join(' | ')
				: '');

		const fullPrompt = `System: ${system}\n\nUser: ${user}`;

		try {
			const resp = await this.http.post('/chat/completions', {
				model: 'gpt-4o-mini',
				messages: [
					{ role: 'system', content: system },
					{ role: 'user', content: user },
				],
				response_format: { type: 'json_object' },
				temperature: 0.2,
			});
			const content: string = resp.data?.choices?.[0]?.message?.content ?? '{}';
			const parsed = JSON.parse(content) as Partial<ColumnIndexes>;
			return {
				indexes: this.normalize(parsed),
				prompt: fullPrompt,
			};
		} catch (e) {
			const errorMsg = `ChatGPT detect failed: ${(e as Error).message}`;
			this.logger.error(errorMsg);
			// Возвращаем дефолты, чтобы пайплайн не падал
			return {
				indexes: { article: 0, brand: 1, name: 2, qty: 3, price: 4 },
				error: errorMsg,
				prompt: fullPrompt,
			};
		}
	}

	private normalize(raw: Partial<ColumnIndexes>): ColumnIndexes {
		const toNum = (v: unknown, d: number) =>
			typeof v === 'number' && Number.isFinite(v) ? v : d;
		return {
			article: toNum(raw.article, 0),
			brand: toNum(raw.brand, 1),
			name: toNum(raw.name, 2),
			qty: toNum(raw.qty, 3),
			price: toNum(raw.price, 4),
		};
	}
}
