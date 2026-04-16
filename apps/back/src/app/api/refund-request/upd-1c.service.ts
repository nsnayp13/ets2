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
		const realizations = await this.em.find(
			RealizationEntity,
			{
				contractor: { code1c: contractorCode },
				period: { $gte: dateBegin, $lte: dateEnd },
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
	 * Полные строки товаров выбранной реализации из 1С (OData), как в печатной форме документа.
	 * Список реализаций для выбора по-прежнему строится из БД ETS (`findUpds`); после выбора — только этот запрос.
	 */
	async findUpdDocumentByOnecId(contractorCode: string, onecId: string): Promise<RawUpdDocument | null> {
		const guid = onecId.trim();
		if (!guid) {
			return null;
		}

		const contractor = await this.em.findOne(ContractorEntity, { code1c: contractorCode });
		if (!contractor?.uid1c) {
			throw new BadRequestException('У контрагента не заполнен guid 1С');
		}

		const repository = this.odataKaWww.getRepository<any>('Document_РеализацияТоваровУслуг' as any);
		const doc = await repository.findOne(guid);
		if (!doc) {
			return null;
		}

		const docContractorKey = String(doc.Контрагент_Key ?? '').toLowerCase();
		const expectedKey = String(contractor.uid1c).toLowerCase();
		if (docContractorKey !== expectedKey) {
			this.logger.warn(
				`findUpdDocumentByOnecId: контрагент документа ${docContractorKey} не совпал с ${expectedKey}`,
			);
			throw new BadRequestException('Документ не относится к выбранному контрагенту');
		}

		// В ответе 1С — только ключи (`Номенклатура_Key` и т.д.), без вложенного объекта `Номенклатура`
		// даже при $expand на навигации коллекции ТЧ. Реквизиты номенклатуры подгружаем отдельно из справочника.
		const productRows = await repository.getCollectionByNavigation(guid, 'Товары');

		const stockRows = await repository.getCollectionByNavigation(guid, 'ВидыЗапасов');
		const gtdKeyByLine = new Map<string, string>();
		for (const row of stockRows) {
			if (row?.LineNumber && row?.НомерГТД_Key && !Upd1cService.isNilOrZeroUuid(row.НомерГТД_Key)) {
				gtdKeyByLine.set(String(row.LineNumber), String(row.НомерГТД_Key));
			}
		}

		const nomenKeysForHints = [
			...new Set(
				productRows
					.map(row => String((row as Record<string, unknown>)?.Номенклатура_Key || '').trim())
					.filter(k => k && !Upd1cService.isNilOrZeroUuid(k)),
			),
		];
		const nomenCatalogHints = await this.loadNomenclatureCatalogHints(nomenKeysForHints);

		const gtdKeyList = [
			...new Set(Array.from(gtdKeyByLine.values()).filter(k => !Upd1cService.isNilOrZeroUuid(k))),
		];
		const gtdByKey = new Map<string, string>();
		const gtdRepo = this.odataKaWww.getRepository<any>('Catalog_НомераГТД' as any);
		for (const key of gtdKeyList) {
			const item = await gtdRepo.findOne(key);
			if (!item) continue;
			const label =
				String(item.РегистрационныйНомер || item.Code || item.НаименованиеТовара || '').trim();
			if (label) gtdByKey.set(key, label);
		}

		return {
			КонтрагентКод: contractorCode,
			КонтрагентНаименование: contractor.title ?? '',
			onecId: guid,
			НомерУПД: String(doc.Number ?? ''),
			ДатаУПД: String(doc.Date ?? ''),
			Товары: {
				Список: productRows.map(row => {
					const r = row as Record<string, unknown>;
					const nomenKey = String(r?.Номенклатура_Key || '').trim();
					const nkNorm = nomenKey ? Upd1cService.normalizeNomenclatureKey1c(nomenKey) : '';
					const hint = nkNorm ? nomenCatalogHints.get(nkNorm) : undefined;
					const gtdKey = gtdKeyByLine.get(String(r?.LineNumber || ''));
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
					return {
						НоменклатураRefKey: nomenKey && !Upd1cService.isNilOrZeroUuid(nomenKey) ? nomenKey : null,
						НоменклатураКод: nomenKey || artLine,
						НоменклатураПроизводительКод: mfrCode,
						НоменклатураПроизводитель: mfrLine || undefined,
						Артикул: artLine,
						АртикулУпд: artLine || undefined,
						НоменклатураНаименование: nameLine,
						Количество: Number(r?.Количество || 0),
						Цена: Number(r?.Цена || 0),
						Сумма: Number(r?.Сумма || 0),
						НомерГТД: gtdKey ? gtdByKey.get(gtdKey) || undefined : undefined,
					};
				}),
			},
		};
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

	private async findContactsByContractorCode(contractorCode: string): Promise<RawUpdContact[]> {
		const contractor = await this.em.findOne(ContractorEntity, { code1c: contractorCode });
		if (!contractor?.uid1c) {
			return [];
		}

		const contractorRows = await this.odataKaWww
			.getRepository<any>('Catalog_Контрагенты' as any)
			.findBy({ Ref_Key: contractor.uid1c } as any, { select: ['Партнер_Key'] as any })
			.getResults();
		const partnerKey = contractorRows?.[0]?.Партнер_Key;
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

		const signatoryKeyNorm = Upd1cService.normGuidKey(Upd1cService.CONTACT_SIGNATORY_ROLE_REF_KEY);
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
			const position = String(contact?.ДолжностьПоВизитке || '').trim();
			return {
				ФИОПолное: fullName,
				ФИОПолноеРП: fullName,
				ФИОСокр: fullName,
				Должность: position,
				ДолжностьРП: position,
			};
		});
	}
}
