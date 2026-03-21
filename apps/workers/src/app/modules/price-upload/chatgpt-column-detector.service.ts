import { Injectable, Logger } from '@nestjs/common';
import { ChatGptService, ChatGptMessage } from '@ets/service';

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

	constructor(private readonly chatGptService: ChatGptService) {}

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

		const messages: ChatGptMessage[] = [
			{ role: 'system', content: system },
			{ role: 'user', content: user },
		];

		try {
			const parsed = await this.chatGptService.sendMessageForJson<Partial<ColumnIndexes>>(
				messages,
				{
					model: 'gpt-4o-mini',
					temperature: 0.2,
				},
			);

			return {
				indexes: this.normalize(parsed),
				prompt: fullPrompt,
			};
		} catch (e) {
			const err = e as Error & { response?: { status?: number; data?: unknown } };
			let errorMsg = (e as Error).message;
			if (err.response) {
				const status = err.response.status ?? '?';
				const dataStr =
					err.response.data != null
						? typeof err.response.data === 'object'
							? JSON.stringify(err.response.data).slice(0, 300)
							: String(err.response.data).slice(0, 300)
						: '';
				errorMsg = `HTTP ${status}${dataStr ? `: ${dataStr}` : ''}`;
			}
			const fullMsg = `ChatGPT detect failed: ${errorMsg}`;
			this.logger.error(fullMsg);
			return {
				indexes: { article: 0, brand: 1, name: 2, qty: 3, price: 4 },
				error: fullMsg,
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
