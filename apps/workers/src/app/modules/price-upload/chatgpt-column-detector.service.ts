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
	indexes: ColumnIndexes | null;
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
			'В CSV файле находится список автозапчастей от поставщиков. Определи индексы колонок (0-based): артикул, бренд, название детали, количество, цену. ' +
			'Разделитель CSV — точка с запятой. Запятая в числах — десятичный разделитель.' +
			(previousFailures && previousFailures.length > 0
				? ` Эти варианты уже проверены — НЕ подходят. Сгенерируй НОВЫЙ набор индексов, отличный от перечисленных: ${previousFailures
						.map(p =>
							JSON.stringify({
								article: p.article,
								brand: p.brand,
								name: p.name,
								qty: p.qty,
								price: p.price,
							}),
						)
						.join(' | ')}. Не повторяй эти комбинации.`
				: '') +
			' CSV (первые 50 строк):\n' +
			sampleCsvContent;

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
			// Не возвращаем дефолтные индексы при ошибке API — GPT не определил колонки.
			// Вызывающий код должен повторять запрос или пробовать другой метод.
			return {
				indexes: null,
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
