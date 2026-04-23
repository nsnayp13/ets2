import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import {
	ContractorEntity,
	OdataBuilderServiceKAWww,
	Product1cEntity,
	ProductEntity,
	REALIZATION_DOCUMENT_TYPE_ID,
	RealizationEntity,
	RefundRequestEntity,
} from '@ets/service';
import type {
	FindUpdsRawResponse,
	RawUpdDocument,
	RawUpdContact,
} from './model/find-upds/find-upds.mapper';

type PetrovichGender = 'male' | 'female' | 'androgynous';
type PetrovichCase = 'genitive';
type PetrovichPerson = {
	gender?: PetrovichGender;
	first?: string;
	middle?: string;
	last?: string;
};
type PetrovichResult = PetrovichPerson;
type PetrovichFn = ((person: PetrovichPerson, gcase: PetrovichCase) => PetrovichResult) & {
	detect_gender: (middle: string) => PetrovichGender;
};

const petrovich = require('petrovich') as PetrovichFn;

const ODATA_ACCUM_GOODS_ORG_RECORD = 'AccumulationRegister_ТоварыОрганизаций_RecordType' as const;

/**
 * Рабочий запрос к регистру «Товары организаций».
 * В `$select` должны остаться не только связи, но и поля, которые используются в расчётах:
 * `Номенклатура_Key`, `НомерГТД_Key`, `Количество`, `Сторно`, `LineNumber`, `ХозяйственнаяОперация`.
 */
const GOODS_ORG_RECORDTYPE_SELECT: readonly string[] = [
	'Номенклатура_Key',
	'НомерГТД_Key',
	'Количество',
	'Сторно',
	'LineNumber',
	'ХозяйственнаяОперация',
	'Номенклатура',
	'НомерГТД',
];
const GOODS_ORG_RECORDTYPE_EXPAND: readonly string[] = ['Номенклатура/Производитель', 'НомерГТД'];

/** Для строк ТЧ `Товары` используем только expand номенклатуры; производителя добираем через регистр/каталог. */
const REALIZATION_PRODUCTS_EXPAND = 'Номенклатура' as const;

/**
 * Имя типа для `cast(guid'…', '<тип>')` по полиморфному `ДокументРеализации` в КА `ka_www`.
 * Рабочий вариант (без префикса `StandardODATA.`): см. проверенный $filter в задаче на OData.
 */
const ODATA_REALIZATION_DOC_CAST_TYPE = 'Document_РеализацияТоваровУслуг' as const;

/** Хоз. операции движений регистра «Товары организаций», относящиеся к возврату от клиента (КА). */
const GOODS_ORG_RETURN_OPERATIONS = [
	'ВозвратТоваровОтКлиента',
	'ВозвратТоваровОтКлиентаПрошлыхПериодов',
] as const;

@Injectable()
export class Upd1cService {
	private readonly logger = new Logger(Upd1cService.name);

	/**
	 * `РольКонтактногоЛица_Key` роли «подписант / директор» в `Catalog_КонтактныеЛицаПартнеров` (ka_www).
	 * Запрос: `$filter=Owner_Key eq guid'<Партнер_Key>'`, `$select=Description,ДолжностьПоВизитке,РолиКонтактногоЛица/РольКонтактногоЛица_Key`
	 * без `$expand`; в ответе фильтруем контакты, у которых в `РолиКонтактногоЛица` есть эта роль.
	 */
	private static readonly CONTACT_SIGNATORY_ROLE_REF_KEY = '163de716-1995-11ef-945a-00155d0a0c11';

	private static normGuidKey(key: unknown): string {
		return String(key ?? '')
			.trim()
			.toLowerCase()
			.replace(/[{}]/g, '');
	}

	/**
	 * Начало календарного дня в UTC (`YYYY-MM-DD` из GraphQL → `Date.UTC(…,0,0,0)`).
	 * Нужен для полуинтервала по `period`: иначе `$lte new Date("…-21")` — это 00:00 UTC и отрезает
	 * реализации с меткой времени позже в тот же календарный день.
	 */
	private static startOfUtcDay(d: Date): Date {
		return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
	}

	private static addUtcDays(d: Date, days: number): Date {
		const out = new Date(d.getTime());
		out.setUTCDate(out.getUTCDate() + days);
		return out;
	}

	/** Сопоставление Ref_Key номенклатуры 1С с `product_1c.idref_1c` и строками УПД. */
	static normalizeNomenclatureKey1c(key: string | null | undefined): string {
		return String(key ?? '')
			.trim()
			.toLowerCase();
	}

	/** Пустой / нулевой GUID — в ТЧ часто приходит как «нет ГТД», не ходим в OData. */
	private static isNilOrZeroUuid(key: unknown): boolean {
		const s = String(key ?? '')
			.trim()
			.replace(/[{}]/g, '')
			.toLowerCase();
		return !s || s === '00000000-0000-0000-0000-000000000000';
	}

	private static looksLikePatronymic(value: string): boolean {
		return /(ич|на)$/i.test(value.trim());
	}

	private static parsePersonForPetrovich(fullName: string): PetrovichPerson | null {
		const parts = fullName.trim().split(/\s+/).filter(Boolean);
		if (parts.length !== 3) {
			return null;
		}
		const [first, second, third] = parts;
		if (Upd1cService.looksLikePatronymic(third)) {
			return {
				last: first,
				first: second,
				middle: third,
			};
		}
		if (Upd1cService.looksLikePatronymic(second)) {
			return {
				first,
				middle: second,
				last: third,
			};
		}
		return null;
	}

	private static declineFullNameToGenitive(fullName: string): string {
		const person = Upd1cService.parsePersonForPetrovich(fullName);
		if (!person) {
			return fullName;
		}
		try {
			const declined = petrovich(person, 'genitive');
			const declinedFullName = [declined.last, declined.first, declined.middle]
				.filter(Boolean)
				.join(' ')
				.trim();
			return declinedFullName || fullName;
		} catch {
			return fullName;
		}
	}

	private static mapPositionToGenitive(position: string): string {
		const normalized = position.trim().toLowerCase();
		switch (normalized) {
			case 'директор': {
				return 'Директора';
			}
			case 'генеральный директор': {
				return 'Генерального директора';
			}
			default: {
				return position;
			}
		}
	}

	/**
	 * Агрегат `Номенклатура_Key|НомерГТД_Key` → знаковое количество по строкам регистра (учёт `Сторно`, `abs` по модулю строки).
	 */
	private static aggregateQtyByNomenGtdFromRegisterRows(
		rows: Record<string, unknown>[],
	): Map<string, number> {
		const out = new Map<string, number>();
		for (const row of rows) {
			const r = row as Record<string, unknown>;
			const nkRaw = String(r?.Номенклатура_Key ?? '').trim();
			if (!nkRaw || Upd1cService.isNilOrZeroUuid(nkRaw)) {
				continue;
			}
			const nk = Upd1cService.normalizeNomenclatureKey1c(nkRaw);
			const gtdRaw = String(r?.НомерГТД_Key ?? '').trim();
			const gtd =
				!gtdRaw || Upd1cService.isNilOrZeroUuid(gtdRaw) ? '' : Upd1cService.normGuidKey(gtdRaw);
			const key = `${nk}|${gtd}`;
			const rawQty = Number(String(r?.Количество ?? '0').replace(',', '.'));
			const qty = Number.isFinite(rawQty) ? Math.abs(rawQty) : 0;
			const storno = r?.Сторно === true;
			const signed = storno ? -qty : qty;
			out.set(key, (out.get(key) ?? 0) + signed);
		}
		return out;
	}

	/**
	 * Из строк регистра с `$expand=Номенклатура,НомерГТД` — подсказки для ТЧ без N+1 в справочники,
	 * если в ответе уже есть развёрнутые объекты (иначе карты останутся разрежёнными — доберём из каталога).
	 */
	private static extractHintsAndGtdFromGoodsOrgRegisterRows(rows: Record<string, unknown>[]): {
		nomenHints: Map<string, { article: string; name: string; mfr: string; mfrCode?: string }>;
		gtdByKeyNorm: Map<string, string>;
	} {
		const nomenHints = new Map<
			string,
			{ article: string; name: string; mfr: string; mfrCode?: string }
		>();
		const gtdByKeyNorm = new Map<string, string>();
		for (const row of rows) {
			const r = row as Record<string, unknown>;
			const nkRaw = String(r?.Номенклатура_Key ?? '').trim();
			if (nkRaw && !Upd1cService.isNilOrZeroUuid(nkRaw)) {
				const nkNorm = Upd1cService.normalizeNomenclatureKey1c(nkRaw);
				const article = Upd1cService.lineNomenArticle1c(r).trim();
				const name = Upd1cService.lineNomenName1c(r).trim();
				const mfr = Upd1cService.lineNomenManufacturer1c(r).trim();
				const n = r?.Номенклатура as Record<string, unknown> | undefined;
				const prodRef = n?.Производитель as Record<string, unknown> | undefined;
				const mfrCode = prodRef ? String(prodRef?.Code ?? '').trim() || undefined : undefined;
				const prev = nomenHints.get(nkNorm);
				nomenHints.set(nkNorm, {
					article: article || prev?.article || '',
					name: name || prev?.name || '',
					mfr: mfr || prev?.mfr || '',
					mfrCode: mfrCode || prev?.mfrCode,
				});
			}
			const gtdRaw = String(r?.НомерГТД_Key ?? '').trim();
			if (gtdRaw && !Upd1cService.isNilOrZeroUuid(gtdRaw)) {
				const gtdObj = r?.НомерГТД as Record<string, unknown> | undefined;
				const label = String(
					gtdObj?.РегистрационныйНомер || gtdObj?.Code || gtdObj?.НаименованиеТовара || '',
				).trim();
				if (label) {
					gtdByKeyNorm.set(Upd1cService.normGuidKey(gtdRaw), label);
				}
			}
		}
		return { nomenHints, gtdByKeyNorm };
	}

	private logGoodsOrgRegisterExpandShapeIssues(
		rows: Record<string, unknown>[],
		guid: string,
	): void {
		for (const row of rows) {
			const r = row as Record<string, unknown>;
			const nkRaw = String(r?.Номенклатура_Key ?? '').trim();
			if (!nkRaw || Upd1cService.isNilOrZeroUuid(nkRaw)) {
				this.logger.warn(`OData регистр реализации ${guid} вернул строку без Номенклатура_Key`);
				continue;
			}
			if (!('Номенклатура' in r) || !r.Номенклатура || typeof r.Номенклатура !== 'object') {
				this.logger.warn(`OData регистр реализации ${guid} не вернул expand Номенклатура`);
				continue;
			}
			const nomen = r.Номенклатура as Record<string, unknown>;
			if (!('Производитель_Key' in nomen)) {
				this.logger.warn(
					`OData регистр реализации ${guid} не вернул Производитель_Key внутри Номенклатура`,
				);
			}
			if (!('НомерГТД' in r)) {
				this.logger.warn(
					`OData регистр реализации ${guid} не вернул поле НомерГТД при select/expand`,
				);
			}
		}
	}

	/** `LineNumber` движения регистра по реализации → `НомерГТД_Key` (как в ТЧ «Виды запасов», без отдельного запроса). */
	private static gtdKeyByLineFromRealizationRegisterRows(
		rows: Record<string, unknown>[],
	): Map<string, string> {
		const m = new Map<string, string>();
		for (const row of rows) {
			const r = row as Record<string, unknown>;
			const ho = String(r?.ХозяйственнаяОперация ?? '').trim();
			if (ho && ho !== 'РеализацияКлиенту') {
				continue;
			}
			const ln = String(r?.LineNumber ?? '').trim();
			const gtdk = String(r?.НомерГТД_Key ?? '').trim();
			if (ln && gtdk && !Upd1cService.isNilOrZeroUuid(gtdk) && !m.has(ln)) {
				m.set(ln, gtdk);
			}
		}
		return m;
	}

	/**
	 * `LineNumber` строки ТЧ «Товары» документа → `НомерГТД_Key` из движений реализации по той же номенклатуре.
	 * Номера строк в регистре и в ТЧ часто расходятся; привязка только по `LineNumber` ломала ключ
	 * «номенклатура|ГТД» для `returnedByNomenGtd` (возврат 0 при живом возврате в 1С).
	 */
	private static buildDocLineToGtdKeyMap(
		realizationRows: Record<string, unknown>[],
		productRows: Record<string, unknown>[],
	): Map<string, string> {
		const out = new Map<string, string>();
		type RegLine = { lineNum: number; nkNorm: string; gtdKey: string };
		const regLines: RegLine[] = [];
		for (const row of realizationRows) {
			const r = row as Record<string, unknown>;
			const ho = String(r?.ХозяйственнаяОперация ?? '').trim();
			if (ho && ho !== 'РеализацияКлиенту') {
				continue;
			}
			const nkRaw = String(r?.Номенклатура_Key ?? '').trim();
			if (!nkRaw || Upd1cService.isNilOrZeroUuid(nkRaw)) {
				continue;
			}
			const gtdRaw = String(r?.НомерГТД_Key ?? '').trim();
			if (!gtdRaw || Upd1cService.isNilOrZeroUuid(gtdRaw)) {
				continue;
			}
			const lnParsed = Number(String(r?.LineNumber ?? '').replace(',', '.'));
			regLines.push({
				lineNum: Number.isFinite(lnParsed) ? lnParsed : 0,
				nkNorm: Upd1cService.normalizeNomenclatureKey1c(nkRaw),
				gtdKey: gtdRaw,
			});
		}

		type DocLine = { lineNum: number; lineKeyStr: string; nkNorm: string };
		const docLines: DocLine[] = [];
		for (let i = 0; i < productRows.length; i++) {
			const r = productRows[i] as Record<string, unknown>;
			const nkRaw = String(r?.Номенклатура_Key ?? '').trim();
			if (!nkRaw || Upd1cService.isNilOrZeroUuid(nkRaw)) {
				continue;
			}
			const rawLn = String(r?.LineNumber ?? '').trim();
			const lineKeyStr = rawLn !== '' ? rawLn : `__row_${i}`;
			const lnParsed = Number(rawLn.replace(',', '.'));
			docLines.push({
				lineNum: Number.isFinite(lnParsed) && rawLn !== '' ? lnParsed : i,
				lineKeyStr,
				nkNorm: Upd1cService.normalizeNomenclatureKey1c(nkRaw),
			});
		}

		const regByNk = new Map<string, RegLine[]>();
		for (const rl of regLines) {
			if (!regByNk.has(rl.nkNorm)) {
				regByNk.set(rl.nkNorm, []);
			}
			regByNk.get(rl.nkNorm)!.push(rl);
		}
		for (const arr of regByNk.values()) {
			arr.sort((a, b) => a.lineNum - b.lineNum);
		}

		const docByNk = new Map<string, DocLine[]>();
		for (const dl of docLines) {
			if (!docByNk.has(dl.nkNorm)) {
				docByNk.set(dl.nkNorm, []);
			}
			docByNk.get(dl.nkNorm)!.push(dl);
		}
		for (const arr of docByNk.values()) {
			arr.sort((a, b) => a.lineNum - b.lineNum);
		}

		for (const [, docArr] of docByNk) {
			const nkNorm = docArr[0]?.nkNorm;
			if (!nkNorm) {
				continue;
			}
			const regArr = regByNk.get(nkNorm) ?? [];
			if (regArr.length === 0) {
				continue;
			}
			if (regArr.length === 1) {
				const gtd = regArr[0].gtdKey;
				for (const d of docArr) {
					out.set(d.lineKeyStr, gtd);
				}
				continue;
			}
			const n = Math.min(docArr.length, regArr.length);
			for (let i = 0; i < n; i++) {
				out.set(docArr[i].lineKeyStr, regArr[i].gtdKey);
			}
		}

		return out;
	}

	/**
	 * Уже возвращённое по карте движений регистра для строки реализации.
	 * Если у строки УПД нет `НомерГТД_Key` из «ВидыЗапасов», а в движении регистра ГТД есть — ключи
	 * `номенклатура|` и `номенклатура|<гтд>` не совпадали бы; без ГТД в строке суммируем все ключи с префиксом `номенклатура|`.
	 * Ограничение: несколько строк УПД без ГТД с одной номенклатурой — каждая получит одну и ту же сумму возвратов по номенклатуре (редкий случай).
	 */
	private static returnedQtyFromRegisterMapForLine(
		map: Map<string, number>,
		nkNorm: string,
		lineGtdPartNorm: string,
	): number {
		if (!nkNorm) {
			return 0;
		}
		if (lineGtdPartNorm) {
			return Math.max(0, map.get(`${nkNorm}|${lineGtdPartNorm}`) ?? 0);
		}
		const prefix = `${nkNorm}|`;
		let sum = 0;
		for (const [k, v] of map.entries()) {
			if (k === prefix || k.startsWith(prefix)) {
				sum += Math.max(0, v);
			}
		}
		return sum;
	}

	/** Поля номенклатуры из строки ТЧ при $expand=Номенклатура (без отдельного запроса к каталогу). */
	private static lineNomenArticle1c(row: Record<string, unknown>): string {
		const n = row?.Номенклатура as Record<string, unknown> | undefined;
		return String(n?.Артикул || n?.Code || '').trim();
	}

	private static lineNomenName1c(row: Record<string, unknown>): string {
		const n = row?.Номенклатура as Record<string, unknown> | undefined;
		return String(n?.Description || n?.НаименованиеПолное || '').trim();
	}

	/** Наименование производителя из строки реализации 1С (при `$expand=Номенклатура($expand=Производитель)`). */
	private static lineNomenManufacturer1c(row: Record<string, unknown>): string {
		const n = row?.Номенклатура as Record<string, unknown> | undefined;
		const prod = n?.Производитель as Record<string, unknown> | undefined;
		return String(prod?.Description ?? '').trim();
	}

	constructor(
		private readonly em: EntityManager,
		private readonly odataKaWww: OdataBuilderServiceKAWww,
	) {}

	/**
	 * По Ref_Key номенклатуры 1С (`product_1c.idref_1c`) подставляет `productId` и `brandId` из каталога ETS.
	 * Данные отображения (название, цена) по-прежнему из 1С.
	 */
	async enrichUpdProductsWithEtsIds(
		products: Array<{
			nomenclatureRefKey?: string | null;
			nomenclatureCode?: string | null;
			article?: string | null;
			productId?: number | null;
			brandId?: number | null;
		}>,
	): Promise<void> {
		for (const p of products) {
			const refRaw =
				(p.nomenclatureRefKey?.trim() || p.nomenclatureCode?.trim() || '').trim() || null;
			let done = false;
			if (refRaw) {
				const p1c = await this.findProduct1cByNomenclatureRef(refRaw);
				if (p1c?.product) {
					await this.em.populate(p1c.product, ['brand']);
					p.productId = p1c.product.id;
					p.brandId = p1c.product.brand?.id ?? null;
					done = true;
				}
			}
			if (!done) {
				const art = p.article?.trim();
				if (art) {
					const prod = await this.em.findOne(ProductEntity, { oem: art }, { populate: ['brand'] });
					if (prod) {
						p.productId = prod.id;
						p.brandId = prod.brand?.id ?? null;
					}
				}
			}
		}
	}

	private async findProduct1cByNomenclatureRef(refRaw: string): Promise<Product1cEntity | null> {
		const trimmed = refRaw.trim();
		if (!trimmed) {
			return null;
		}
		let p1c = await this.em.findOne(
			Product1cEntity,
			{ idref1c: trimmed, markDel: false },
			{ populate: ['product'] },
		);
		if (p1c) {
			return p1c;
		}
		const norm = Upd1cService.normalizeNomenclatureKey1c(trimmed);
		if (norm && norm !== trimmed) {
			p1c = await this.em.findOne(
				Product1cEntity,
				{ idref1c: norm, markDel: false },
				{ populate: ['product'] },
			);
			if (p1c) {
				return p1c;
			}
		}
		const conn = this.em.getConnection();
		const rows = (await conn.execute(
			`SELECT id FROM public.product_1c WHERE mark_del = false AND lower(idref_1c::text) = lower(?) LIMIT 1`,
			[trimmed],
		)) as Array<{ id: string | number }>;
		const id = rows[0]?.id;
		if (id == null) {
			return null;
		}
		return this.em.findOne(
			Product1cEntity,
			{ id: Number(id) },
			{
				populate: ['product'],
			},
		);
	}

	/**
	 * Вызов 1С SOAP ЦепочкаСчётФактур: УПД и контакты по контрагенту и периоду.
	 * Возвращает ответ в виде, как отдаёт 1С (кириллица). Маппинг в Latin — в резолвере.
	 */
	async findUpds(
		contractorCode: string,
		dateBegin: Date,
		dateEnd: Date,
	): Promise<FindUpdsRawResponse> {
		const periodFrom = Upd1cService.startOfUtcDay(dateBegin);
		const periodToExclusive = Upd1cService.addUtcDays(Upd1cService.startOfUtcDay(dateEnd), 1);
		const realizations = await this.em.find(
			RealizationEntity,
			{
				contractor: { code1c: contractorCode },
				period: { $gte: periodFrom, $lt: periodToExclusive },
				documentType: REALIZATION_DOCUMENT_TYPE_ID,
			},
			{
				fields: ['id', 'docName', 'period', 'onecId'],
				orderBy: { period: 'desc', id: 'desc' },
			},
		);

		const updsList = (realizations ?? [])
			.filter(real => Boolean(real.docName?.trim()))
			.map(real => ({
				Организация: '',
				ХозОперация: '',
				ДокументОснование: '',
				КонтрагентКод: contractorCode,
				КонтрагентНаименование: '',
				realizationId: real.id,
				НомерУПД: String(real.docName).trim(),
				onecId: real.onecId?.trim() ? String(real.onecId).trim() : null,
				ДатаУПД:
					real.period instanceof Date
						? real.period.toISOString()
						: new Date(String(real.period)).toISOString(),
				Товары: { Список: [] },
				recentRequestIds: [] as { id: number; uid: string; date: string }[],
			}))
			.filter((doc, idx, arr) => {
				const key = doc.onecId ?? doc.НомерУПД;
				return arr.findIndex(x => (x.onecId ?? x.НомерУПД) === key) === idx;
			});

		// recentRequestIds по существующим возвратам (статусы не 6,5,3,7)
		const refundRepo = this.em.getRepository(RefundRequestEntity);
		for (let i = 0; i < updsList.length; i++) {
			const doc = updsList[i];
			const docNumber = doc.НомерУПД;
			const docDate = doc.ДатаУПД ? new Date(doc.ДатаУПД) : null;
			if (!docNumber || !docDate) {
				doc.recentRequestIds = [];
				continue;
			}
			const found = await refundRepo.find(
				{
					documentNumber: docNumber,
					documentDate: docDate,
					status: { id: { $nin: [6, 5, 3, 7] } },
				},
				{ populate: ['status'] },
			);
			doc.recentRequestIds = found.map((f: RefundRequestEntity) => ({
				id: f.id,
				uid: f.uuid ?? '',
				date:
					f.dateCreate instanceof Date
						? f.dateCreate.toISOString()
						: String(f.dateCreate),
			}));
		}

		const contactsList = await this.findContactsByContractorCode(contractorCode);

		return {
			УПД: updsList,
			Контакты: { Список: contactsList },
		};
	}

	/**
	 * Полные строки товаров выбранной реализации для возврата.
	 * Документ 1С (`findOne` + ТЧ `Товары`) — только то, чего нет в движениях регистра: проверка `Контрагент_Key`,
	 * номер/дата УПД, **цена и сумма** по строкам. Номенклатура, ГТД, количества отгрузки/возврата — из регистра.
	 */
	async findUpdDocumentByOnecId(contractorCode: string, onecId: string): Promise<RawUpdDocument | null> {
		const guid = onecId.trim();
		if (!guid) {
			return null;
		}

		const contractor = await this.em.findOne(ContractorEntity, { code1c: contractorCode });
		if (!contractor) {
			throw new BadRequestException('Контрагент не найден');
		}

		const repository = this.odataKaWww.getRepository<any>('Document_РеализацияТоваровУслуг' as any);
		const doc = await repository.findOne(guid);
		if (!doc) {
			return null;
		}

		await this.assertRealizationBelongsToContractor(doc as Record<string, unknown>, contractor);

		// ТЧ `Товары` — цена/сумма и порядок строк; номенклатура/ГТД/кол-ва — из регистра по Recorder (+ возвраты).
		const [productRows, realizationRegRows, returnedByNomenGtd] = await Promise.all([
			repository.getCollectionByNavigation(guid, 'Товары', REALIZATION_PRODUCTS_EXPAND),
			this.queryGoodsOrgRealizationRecorderRows(guid).catch((err: unknown) => {
				this.logger.warn(
					`ТоварыОрганизаций (Recorder по реализации ${guid}): ${
						err instanceof Error ? err.message : String(err)
					}`,
				);
				return [] as Record<string, unknown>[];
			}),
			this.loadReturnedQtyByRealizationFromGoodsOrgRegister(guid),
		]);
		this.logger.debug(
			`Реализация.Товары (навигация по документу ${guid}): ${JSON.stringify(productRows)}`,
		);
		this.logGoodsOrgRegisterExpandShapeIssues(realizationRegRows, guid);

		const soldByNomenGtd = Upd1cService.aggregateQtyByNomenGtdFromRegisterRows(realizationRegRows);
		const { nomenHints: hintsFromReg, gtdByKeyNorm: gtdFromRegister } =
			Upd1cService.extractHintsAndGtdFromGoodsOrgRegisterRows(realizationRegRows);

		const gtdKeyByLine = Upd1cService.gtdKeyByLineFromRealizationRegisterRows(realizationRegRows);
		const gtdKeyByDocLine = Upd1cService.buildDocLineToGtdKeyMap(
			realizationRegRows,
			productRows as Record<string, unknown>[],
		);

		const nomenKeysForHints = [
			...new Set(
				productRows
					.map(row => String((row as Record<string, unknown>)?.Номенклатура_Key || '').trim())
					.filter(k => k && !Upd1cService.isNilOrZeroUuid(k)),
			),
		];
		const nomenKeysNeedCatalog = nomenKeysForHints.filter(k => {
			const norm = Upd1cService.normalizeNomenclatureKey1c(k);
			const h = hintsFromReg.get(norm);
			return (
				!h ||
				!String(h.article ?? '').trim() ||
				!String(h.name ?? '').trim() ||
				(!String(h.mfr ?? '').trim() && !String(h.mfrCode ?? '').trim())
			);
		});
		const hintsFromCatalog = await this.loadNomenclatureCatalogHints(nomenKeysNeedCatalog);
		const nomenCatalogHints = new Map(hintsFromReg);
		for (const [k, v] of hintsFromCatalog.entries()) {
			nomenCatalogHints.set(k, v);
		}

		const gtdKeyList = [
			...new Set(
				[...Array.from(gtdKeyByDocLine.values()), ...Array.from(gtdKeyByLine.values())].filter(
					k => k && !Upd1cService.isNilOrZeroUuid(k),
				),
			),
		];
		const gtdByKey = new Map<string, string>(gtdFromRegister);
		const gtdRepo = this.odataKaWww.getRepository<any>('Catalog_НомераГТД' as any);
		for (const key of gtdKeyList) {
			const norm = Upd1cService.normGuidKey(key);
			if (gtdByKey.has(norm)) {
				continue;
			}
			try {
				const item = await gtdRepo.findOne(key);
				if (!item) {
					continue;
				}
				const label = String(
					item.РегистрационныйНомер || item.Code || item.НаименованиеТовара || '',
				).trim();
				if (label) {
					gtdByKey.set(norm, label);
				}
			} catch {
				// пропуск при ошибке одной записи ГТД
			}
		}

		return {
			КонтрагентКод: contractorCode,
			КонтрагентНаименование: contractor.title ?? '',
			onecId: guid,
			НомерУПД: String(doc.Number ?? ''),
			ДатаУПД: String(doc.Date ?? ''),
			Товары: {
				Список: productRows.map((row, rowIdx) => {
					const r = row as Record<string, unknown>;
					const nomenKey = String(r?.Номенклатура_Key || '').trim();
					const nkNorm = nomenKey ? Upd1cService.normalizeNomenclatureKey1c(nomenKey) : '';
					const hint = nkNorm ? nomenCatalogHints.get(nkNorm) : undefined;
					const rawLn = String(r?.LineNumber ?? '').trim();
					const lineKeyStr = rawLn !== '' ? rawLn : `__row_${rowIdx}`;
					const gtdKey =
						gtdKeyByDocLine.get(lineKeyStr) ??
						gtdKeyByLine.get(rawLn) ??
						gtdKeyByLine.get(lineKeyStr);
					let artLine = Upd1cService.lineNomenArticle1c(r);
					let nameLine = Upd1cService.lineNomenName1c(r);
					let mfrLine = Upd1cService.lineNomenManufacturer1c(r);
					const n = r?.Номенклатура as Record<string, unknown> | undefined;
					const prodRef = n?.Производитель as Record<string, unknown> | undefined;
					let mfrCode = String(prodRef?.Code ?? '').trim() || undefined;
					if (hint) {
						if (hint.article) {
							artLine = hint.article;
						}
						if (hint.name) {
							nameLine = hint.name;
						}
						if (hint.mfr) {
							mfrLine = hint.mfr;
						}
						if (hint.mfrCode) {
							mfrCode = hint.mfrCode;
						}
					}
					const gtdPart =
						gtdKey && !Upd1cService.isNilOrZeroUuid(gtdKey)
							? Upd1cService.normGuidKey(gtdKey)
							: '';
					const lineKey = `${nkNorm}|${gtdPart}`;
					const qtyFromReg = soldByNomenGtd.get(lineKey);
					const qtyDoc =
						qtyFromReg !== undefined
							? Math.max(0, qtyFromReg)
							: Number(r?.Количество || 0);
					const returnedNet = Upd1cService.returnedQtyFromRegisterMapForLine(
						returnedByNomenGtd,
						nkNorm,
						gtdPart,
					);
					const available = Math.max(0, qtyDoc - returnedNet);
					this.logger.debug(
						`findUpdDocumentByOnecId line: ${JSON.stringify({
							guid,
							lineNumber: rawLn,
							article: artLine,
							nomenclatureKey: nomenKey,
							gtdKey,
							gtdNumber:
								gtdKey && !Upd1cService.isNilOrZeroUuid(gtdKey)
									? gtdByKey.get(Upd1cService.normGuidKey(gtdKey)) || null
									: null,
							lineKey,
							qtyFromReg: qtyFromReg ?? null,
							returnedNet,
							available,
						})}`,
					);
					return {
						НоменклатураRefKey: nomenKey && !Upd1cService.isNilOrZeroUuid(nomenKey) ? nomenKey : null,
						НоменклатураКод: nomenKey || artLine,
						НоменклатураПроизводительКод: mfrCode,
						НоменклатураПроизводитель: mfrLine || undefined,
						Артикул: artLine,
						АртикулУпд: artLine || undefined,
						НоменклатураНаименование: nameLine,
						Количество: qtyDoc,
						Цена: Number(r?.Цена || 0),
						Сумма: Number(r?.Сумма || 0),
						НомерГТД:
							gtdKey && !Upd1cService.isNilOrZeroUuid(gtdKey)
								? gtdByKey.get(Upd1cService.normGuidKey(gtdKey)) || undefined
								: undefined,
						ВозвращеноПоРегистру: returnedNet,
						ДоступноКВозврату: available,
					};
				}),
			},
		};
	}

	/**
	 * Движения регистра «Товары организаций» по документу реализации и хоз. операциям возврата от клиента.
	 * Ключ: `normalize(Номенклатура_Key)|normalize(НомерГТД_Key или '')` → суммарное возвращённое количество (учёт Сторно).
	 */
	private async loadReturnedQtyByRealizationFromGoodsOrgRegister(
		realizationRefKey: string,
	): Promise<Map<string, number>> {
		const out = new Map<string, number>();
		const guid = realizationRefKey.trim().replace(/[{}]/g, '').toLowerCase();
		if (!guid || Upd1cService.isNilOrZeroUuid(guid)) {
			return out;
		}

		const hoClause = GOODS_ORG_RETURN_OPERATIONS.map(
			op => `ХозяйственнаяОперация eq '${op}'`,
		).join(' or ');

		try {
			const rows = await this.queryGoodsOrgReturnMovementsForRealization(hoClause, guid);
			this.logger.debug(
				`ТоварыОрганизаций (возвраты сырые по реализации ${guid}): ${JSON.stringify(rows)}`,
			);
			const aggregated = Upd1cService.aggregateQtyByNomenGtdFromRegisterRows(rows);
			this.logger.debug(
				`ТоварыОрганизаций (возвраты агрегат по реализации ${guid}): ${JSON.stringify(
					Array.from(aggregated.entries()),
				)}`,
			);
			return aggregated;
		} catch (err) {
			this.logger.warn(
				`ТоварыОрганизаций (возвраты по реализации ${guid}): ${
					err instanceof Error ? err.message : String(err)
				}`,
			);
		}

		return out;
	}

	/**
	 * Строки `AccumulationRegister_ТоварыОрганизаций_RecordType`.
	 * `$expand` только там, где нужны вложенные `Номенклатура`/`НомерГТД` (движения реализации).
	 * Для возвратов агрегируем по `_Key` на корне строки — expand лишний и дублирует тяжёлый ответ.
	 */
	private async queryGoodsOrgRecordTypeRows(
		filterExpr: string,
		expandNomenAndGtd: boolean,
	): Promise<Record<string, unknown>[]> {
		const repo = this.odataKaWww.getRepository<Record<string, unknown>>(
			ODATA_ACCUM_GOODS_ORG_RECORD as any,
		);
		if (expandNomenAndGtd) {
			repo.findAll({
				select: [...GOODS_ORG_RECORDTYPE_SELECT] as any,
				addExpandForNestedSelect: false,
			});
			for (const ex of GOODS_ORG_RECORDTYPE_EXPAND) {
				repo.addExpandField(ex);
			}
		}
		return repo.addFilterExpression(filterExpr).getResultsPaginated();
	}

	/** Движения регистра, записанные документом реализации (`Recorder eq cast(..., 'Document_РеализацияТоваровУслуг')`). */
	private async queryGoodsOrgRealizationRecorderRows(guid: string): Promise<Record<string, unknown>[]> {
		const g = guid.trim().replace(/[{}]/g, '').toLowerCase();
		const filter = `Recorder eq cast(guid'${g}', '${ODATA_REALIZATION_DOC_CAST_TYPE}')`;
		return this.queryGoodsOrgRecordTypeRows(filter, true);
	}

	/**
	 * Возвраты по реализации: хоз. операция + ссылка на УПД в `ДокументРеализации`.
	 * В `ka_www` корректно отрабатывает сравнение через `cast(guid'…', 'Document_…')`.
	 * Строковый литерал `eq 'uuid'` может не находить существующие возвратные движения.
	 */
	private async queryGoodsOrgReturnMovementsForRealization(
		hoClause: string,
		guid: string,
	): Promise<Record<string, unknown>[]> {
		const g = guid.trim().replace(/[{}]/g, '').toLowerCase();
		const filter = `(${hoClause}) and ДокументРеализации eq cast(guid'${g}', '${ODATA_REALIZATION_DOC_CAST_TYPE}')`;
		return this.queryGoodsOrgRecordTypeRows(filter, true);
	}

	/**
	 * Если в строке ТЧ нет развёрнутой `Номенклатуры` (deferred / не тот $expand), подтягиваем
	 * артикул и наименование из `Catalog_Номенклатура` по `Номенклатура_Key`.
	 */
	private async loadNomenclatureCatalogHints(
		nomenclatureKeys: string[],
	): Promise<
		Map<string, { article: string; name: string; mfr: string; mfrCode?: string }>
	> {
		const out = new Map<string, { article: string; name: string; mfr: string; mfrCode?: string }>();
		const nomRepo = this.odataKaWww.getRepository<any>('Catalog_Номенклатура' as any);
		const mfrRepo = this.odataKaWww.getRepository<any>('Catalog_Производители' as any);
		for (const key of nomenclatureKeys) {
			const trimmed = String(key ?? '').trim();
			if (!trimmed || Upd1cService.isNilOrZeroUuid(trimmed)) {
				continue;
			}
			const norm = Upd1cService.normalizeNomenclatureKey1c(trimmed);
			if (out.has(norm)) {
				continue;
			}
			try {
				const nom = await nomRepo.findOne(trimmed);
				if (!nom) {
					continue;
				}
				const article = String(nom.Артикул || nom.Code || '').trim();
				const name = String(nom.Description || nom.НаименованиеПолное || '').trim();
				let mfr = '';
				let mfrCode: string | undefined;
				const pk = nom.Производитель_Key as string | null | undefined;
				if (pk && !Upd1cService.isNilOrZeroUuid(pk)) {
					const pref = await mfrRepo.findOne(pk);
					mfr = String(pref?.Description ?? '').trim();
					mfrCode = String(pref?.Code ?? '').trim() || undefined;
				}
				out.set(norm, { article, name, mfr, mfrCode });
			} catch (err) {
				this.logger.debug(
					`Номенклатура OData ${trimmed}: ${err instanceof Error ? err.message : String(err)}`,
				);
			}
		}
		return out;
	}

	/**
	 * Документ УПД должен относиться к выбранному контрагенту: совпадение `Контрагент_Key` с `uid1c` из БД
	 * **или** (если в БД устарел guid) совпадение кода контрагента в 1С (`КодАльфа` / `Code`) с `code1c`.
	 */
	private async assertRealizationBelongsToContractor(
		doc: Record<string, unknown>,
		contractor: ContractorEntity,
	): Promise<void> {
		const docKeyRaw = doc['Контрагент_Key'];
		if (Upd1cService.isNilOrZeroUuid(docKeyRaw)) {
			throw new BadRequestException('У документа реализации не указан контрагент');
		}
		const docKey = Upd1cService.normGuidKey(docKeyRaw);
		const ourUid = contractor.uid1c ? Upd1cService.normGuidKey(contractor.uid1c) : '';
		if (ourUid && docKey === ourUid) {
			return;
		}

		const catRepo = this.odataKaWww.getRepository<any>('Catalog_Контрагенты' as any);
		const contractorFromDoc = (await catRepo.findOne(docKey)) as Record<string, unknown> | null;
		const onecCode = String(
			contractorFromDoc?.['КодАльфа'] ?? contractorFromDoc?.['Code'] ?? '',
		).trim();
		const ourCode = String(contractor.code1c ?? '').trim();
		if (onecCode && ourCode && onecCode === ourCode) {
			return;
		}
		throw new BadRequestException('Документ не относится к выбранному контрагенту');
	}

	private async findContactsByContractorCode(contractorCode: string): Promise<RawUpdContact[]> {
		const contractor = await this.em.findOne(ContractorEntity, { code1c: contractorCode });
		if (!contractor) {
			return [];
		}
		const code1cTrim = contractor.code1c?.trim() ?? '';
		const uidTrim = contractor.uid1c?.trim() ?? '';
		if (!uidTrim && !code1cTrim) {
			return [];
		}

		const contrRepo = this.odataKaWww.getRepository<any>('Catalog_Контрагенты' as any);
		let partnerKey: string | null | undefined;

		if (uidTrim) {
			const byRef = await contrRepo
				.findBy({ Ref_Key: uidTrim } as any, { select: ['Партнер_Key'] as any })
				.getResults();
			partnerKey = byRef?.[0]?.Партнер_Key;
		}

		/** В КА код из нашей БД — поле `КодАльфа` (см. создание контрагента в 1С); `requisite.code_1c` → `code1c`. */
		if (!partnerKey && code1cTrim) {
			const byCodeAlfa = await contrRepo
				.findBy({ КодАльфа: code1cTrim } as any, { select: ['Партнер_Key'] as any })
				.getResults();
			partnerKey = byCodeAlfa?.[0]?.Партнер_Key;
			if (partnerKey) {
				this.logger.debug(
					`findContactsByContractorCode: Партнер_Key по КодАльфа=${code1cTrim} (Ref_Key в БД: ${uidTrim || '—'})`,
				);
			}
		}

		if (!partnerKey) {
			return [];
		}

		const contactsRaw = await this.odataKaWww
			.getRepository<any>('Catalog_КонтактныеЛицаПартнеров' as any)
			.findBy({ Owner_Key: partnerKey } as any, {
				select: [
					'Description',
					'ДолжностьПоВизитке',
					'РолиКонтактногоЛица/РольКонтактногоЛица_Key' as any,
				],
				addExpandForNestedSelect: false,
			})
			.getResults();

		const signatoryKeyNorm = Upd1cService.normGuidKey(
			Upd1cService.CONTACT_SIGNATORY_ROLE_REF_KEY,
		);
		const contacts = (contactsRaw ?? []).filter((contact: any) => {
			const roles = contact?.РолиКонтактногоЛица;
			if (!Array.isArray(roles) || roles.length === 0) {
				return false;
			}
			return roles.some(
				(row: { РольКонтактногоЛица_Key?: unknown }) =>
					Upd1cService.normGuidKey(row?.РольКонтактногоЛица_Key) === signatoryKeyNorm,
			);
		});

		return contacts.map((contact: any) => {
			const fullName = String(contact?.Description || '').trim();
			const fullNameRp = Upd1cService.declineFullNameToGenitive(fullName);
			const position = String(contact?.ДолжностьПоВизитке || '').trim();
			const positionRp = Upd1cService.mapPositionToGenitive(position);
			return {
				ФИОПолное: fullName,
				ФИОПолноеРП: fullNameRp,
				ФИОСокр: fullName,
				Должность: position,
				ДолжностьРП: positionRp,
			};
		});
	}
}
