import type { RefundRequestId } from '@ets/service';
import type { RefundRequestFindUpdsOutput } from './refund-request-find-upds.output';
import type { RefundRequestUpdDocumentOutput } from './refund-request-upd-document.output';
import type { RefundRequestUpdContactOutput } from './refund-request-upd-contact.output';

/** Ответ 1С (кириллица) — то, что возвращает upd-1c.service */
export interface FindUpdsRawResponse {
	УПД: RawUpdDocument[];
	Контакты: { Список: RawUpdContact[] };
}

export interface RawUpdDocument {
	Организация?: string;
	ХозОперация?: string;
	ДокументОснование?: string;
	КонтрагентКод: string;
	КонтрагентНаименование: string;
	НомерИсходногоДокумента?: string;
	ДатаИсходногоДокумента?: string;
	ЕстьОснование?: boolean;
	НомерУПД: string;
	/** GUID в 1С (Ref_Key документа реализации). */
	onecId?: string | null;
	/** id строки `ordr.realization` (только для строк из БД / списка реализаций). */
	realizationId?: number;
	ДатаУПД: string;
	ФИОРуководитель?: string;
	ДолжностьРуководитель?: string;
	Товары: { Список: RawUpdProductItem[] };
	recentRequestIds?: { id: RefundRequestId; uid: string; date: string }[];
}

/** 1С может присылать числа строками ("24", "331"). */
export interface RawUpdProductItem {
	/** Ref_Key номенклатуры 1С (если есть); для сопоставления с `product_1c`. */
	НоменклатураRefKey?: string | null;
	НоменклатураКод: string;
	НоменклатураПроизводительКод?: string;
	НоменклатураПроизводитель?: string;
	/** Наш prdt.product.oem — в createRefundRequest и поиск Product. */
	Артикул: string;
	/** Артикул из каталога 1С — только для отображения в списке УПД. */
	АртикулУпд?: string;
	НоменклатураНаименование: string;
	Количество: number | string;
	Цена: number | string;
	Сумма?: number | string;
	НДС?: number | string;
	НомерГТД?: string;
	/** Уже возвращено по движениям регистра «Товары организаций» (1С), для этой строки. */
	ВозвращеноПоРегистру?: number;
	/** Остаток к возврату: max(0, Количество − ВозвращеноПоРегистру). */
	ДоступноКВозврату?: number;
}

export interface RawUpdContact {
	ФИОПолное: string;
	ФИОПолноеРП: string;
	ФИОСокр?: string;
	Должность: string;
	ДолжностьРП: string;
}

function toNum(v: number | string | undefined): number {
	if (v === undefined || v === null) return 0;
	const n = typeof v === 'number' ? v : Number(v);
	return Number.isFinite(n) ? n : 0;
}

function formatYmdLocal(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

/** Календарная дата УПД: не toISOString() (сдвиг дня в UTC). */
function normalizeDate(value?: string | null): string | null {
	if (!value || value === '0001-01-01') {
		return null;
	}

	const raw = String(value).trim();
	if (!raw) {
		return null;
	}

	// Уже дата в начале строки — не конвертируем в Date (UTC-срез).
	if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
		return raw.slice(0, 10);
	}

	const dmy = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
	if (dmy) {
		return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
	}

	const msJson = raw.match(/^\/Date\((-?\d+)\)\/$/);
	if (msJson) {
		const ts = Number(msJson[1]);
		if (Number.isFinite(ts)) {
			const date = new Date(ts);
			if (!Number.isNaN(date.getTime())) {
				return formatYmdLocal(date);
			}
		}
		return null;
	}

	if (/^\d+$/.test(raw)) {
		const timestamp = Number(raw);
		if (Number.isFinite(timestamp)) {
			const date = new Date(timestamp);
			if (!Number.isNaN(date.getTime())) {
				return formatYmdLocal(date);
			}
		}
	}

	const date = new Date(raw);
	if (!Number.isNaN(date.getTime())) {
		return formatYmdLocal(date);
	}

	return raw;
}

function mapProductItem(
	r: RawUpdProductItem,
): RefundRequestUpdDocumentOutput['products']['list'][number] {
	return {
		nomenclatureRefKey: r.НоменклатураRefKey?.trim() ? r.НоменклатураRefKey.trim() : null,
		nomenclatureCode: r.НоменклатураКод,
		manufacturerCode: r.НоменклатураПроизводительКод,
		manufacturer: r.НоменклатураПроизводитель,
		article: r.Артикул,
		onecArticle: r.АртикулУпд?.trim() ? r.АртикулУпд.trim() : null,
		nomenclatureName: r.НоменклатураНаименование,
		quantity: toNum(r.Количество),
		price: toNum(r.Цена),
		sum: r.Сумма !== undefined && r.Сумма !== null ? toNum(r.Сумма) : undefined,
		vat: r.НДС !== undefined && r.НДС !== null ? toNum(r.НДС) : undefined,
		gtdNumber: r.НомерГТД,
		quantityReturnedRegister:
			r.ВозвращеноПоРегистру !== undefined && r.ВозвращеноПоРегистру !== null
				? toNum(r.ВозвращеноПоРегистру)
				: undefined,
		quantityAvailableForReturn:
			r.ДоступноКВозврату !== undefined && r.ДоступноКВозврату !== null
				? toNum(r.ДоступноКВозврату)
				: undefined,
	};
}

function mapDocument(d: RawUpdDocument): RefundRequestUpdDocumentOutput {
	return {
		organization: d.Организация,
		operationType: d.ХозОперация,
		baseDocument: d.ДокументОснование,
		contractorCode: d.КонтрагентКод,
		contractorName: d.КонтрагентНаименование,
		sourceDocumentNumber: d.НомерИсходногоДокумента,
		sourceDocumentDate: normalizeDate(d.ДатаИсходногоДокумента),
		hasBase: d.ЕстьОснование,
		documentNumber: d.НомерУПД,
		onecId: d.onecId?.trim() ? d.onecId.trim() : null,
		realizationId: d.realizationId ?? null,
		documentDate: normalizeDate(d.ДатаУПД) ?? '',
		directorFullName: d.ФИОРуководитель,
		directorPosition: d.ДолжностьРуководитель,
		products: { list: (d.Товары?.Список ?? []).map(mapProductItem) },
		recentRequestIds: d.recentRequestIds,
	};
}

function mapContact(c: RawUpdContact): RefundRequestUpdContactOutput {
	return {
		fullName: c.ФИОПолное,
		fullNameRp: c.ФИОПолноеРП,
		fullNameShort: c.ФИОСокр,
		position: c.Должность,
		positionRp: c.ДолжностьРП,
	};
}

export function mapFindUpdsResponse(raw: FindUpdsRawResponse): RefundRequestFindUpdsOutput {
	return {
		updDocuments: (raw.УПД ?? []).map(mapDocument),
		contacts: {
			list: (raw.Контакты?.Список ?? []).map(mapContact),
		},
	};
}
