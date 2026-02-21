import type { FindUpdsResponseType } from './find-upds-response.model';
import type { UpdDocumentType } from './upd-document.model';
import type { UpdContactType } from './upd-contact.model';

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
	ДатаУПД: string;
	ФИОРуководитель?: string;
	ДолжностьРуководитель?: string;
	Товары: { Список: RawUpdProductItem[] };
	recentRequestIds?: { id: number; uid: string; date: string }[];
}

/** 1С может присылать числа строками ("24", "331"). */
export interface RawUpdProductItem {
	НоменклатураКод: string;
	НоменклатураПроизводительКод?: string;
	НоменклатураПроизводитель?: string;
	Артикул: string;
	НоменклатураНаименование: string;
	Количество: number | string;
	Цена: number | string;
	Сумма?: number | string;
	НДС?: number | string;
	НомерГТД?: string;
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

function mapProductItem(r: RawUpdProductItem): UpdDocumentType['products']['list'][number] {
	return {
		nomenclatureCode: r.НоменклатураКод,
		manufacturerCode: r.НоменклатураПроизводительКод,
		manufacturer: r.НоменклатураПроизводитель,
		article: r.Артикул,
		nomenclatureName: r.НоменклатураНаименование,
		quantity: toNum(r.Количество),
		price: toNum(r.Цена),
		sum: r.Сумма !== undefined && r.Сумма !== null ? toNum(r.Сумма) : undefined,
		vat: r.НДС !== undefined && r.НДС !== null ? toNum(r.НДС) : undefined,
		gtdNumber: r.НомерГТД,
	};
}

function mapDocument(d: RawUpdDocument): UpdDocumentType {
	return {
		organization: d.Организация,
		operationType: d.ХозОперация,
		baseDocument: d.ДокументОснование,
		contractorCode: d.КонтрагентКод,
		contractorName: d.КонтрагентНаименование,
		sourceDocumentNumber: d.НомерИсходногоДокумента,
		sourceDocumentDate:
			d.ДатаИсходногоДокумента && d.ДатаИсходногоДокумента !== '0001-01-01'
				? d.ДатаИсходногоДокумента
				: null,
		hasBase: d.ЕстьОснование,
		documentNumber: d.НомерУПД,
		documentDate: d.ДатаУПД,
		directorFullName: d.ФИОРуководитель,
		directorPosition: d.ДолжностьРуководитель,
		products: { list: (d.Товары?.Список ?? []).map(mapProductItem) },
		recentRequestIds: d.recentRequestIds,
	};
}

function mapContact(c: RawUpdContact): UpdContactType {
	return {
		fullName: c.ФИОПолное,
		fullNameRp: c.ФИОПолноеРП,
		fullNameShort: c.ФИОСокр,
		position: c.Должность,
		positionRp: c.ДолжностьРП,
	};
}

export function mapFindUpdsResponse(raw: FindUpdsRawResponse): FindUpdsResponseType {
	return {
		updDocuments: (raw.УПД ?? []).map(mapDocument),
		contacts: {
			list: (raw.Контакты?.Список ?? []).map(mapContact),
		},
	};
}
