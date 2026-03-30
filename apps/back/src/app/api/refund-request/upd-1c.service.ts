import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import {
	ContractorEntity,
	OdataBuilderServiceKAWww,
	Product1cEntity,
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

	/** Сопоставление Ref_Key номенклатуры 1С с `product_1c.idref_1c`. */
	private static normNomenKey(key: string): string {
		return String(key ?? '')
			.trim()
			.toLowerCase();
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

	constructor(
		private readonly em: EntityManager,
		private readonly odataKaWww: OdataBuilderServiceKAWww,
	) {}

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
			} as any,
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

		const [productRows, stockRows] = await Promise.all([
			repository.getCollectionByNavigation(guid, 'Товары', 'Номенклатура'),
			repository.getCollectionByNavigation(guid, 'ВидыЗапасов'),
		]);
		const gtdKeyByLine = new Map<string, string>();
		for (const row of stockRows) {
			if (row?.LineNumber && row?.НомерГТД_Key) {
				gtdKeyByLine.set(String(row.LineNumber), String(row.НомерГТД_Key));
			}
		}

		const nomenclatureKeys = [
			...new Set(
				productRows.map(row => String(row?.Номенклатура_Key || '').trim()).filter(Boolean),
			),
		];

		const product1cByNomenKey = new Map<string, Product1cEntity>();
		if (nomenclatureKeys.length) {
			const product1cRows = await this.em.find(
				Product1cEntity,
				{ idref1c: { $in: nomenclatureKeys }, markDel: false },
				{ populate: ['product', 'product.brand'] },
			);
			for (const p1c of product1cRows) {
				product1cByNomenKey.set(Upd1cService.normNomenKey(p1c.idref1c), p1c);
			}
		}

		const gtdKeyList = [...new Set(Array.from(gtdKeyByLine.values()))];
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
					const nk = Upd1cService.normNomenKey(String(r?.Номенклатура_Key || ''));
					const gtdKey = gtdKeyByLine.get(String(r?.LineNumber || ''));
					const artLine = Upd1cService.lineNomenArticle1c(r);
					const nameLine = Upd1cService.lineNomenName1c(r);
					const p1c = product1cByNomenKey.get(nk);
					if (p1c?.product) {
						const prod = p1c.product;
						const brand = prod.brand;
						return {
							НоменклатураКод: String(r?.Номенклатура_Key || '').trim() || p1c.code1c || nk,
							НоменклатураПроизводительКод: brand?.code,
							НоменклатураПроизводитель: brand?.name,
							Артикул: String(prod.oem || '').trim(),
							АртикулУпд: artLine || undefined,
							НоменклатураНаименование: nameLine || String(prod.name || '').trim(),
							Количество: Number(r?.Количество || 0),
							Цена: Number(r?.Цена || 0),
							Сумма: Number(r?.Сумма || 0),
							НомерГТД: gtdKey ? gtdByKey.get(gtdKey) || undefined : undefined,
						};
					}

					return {
						НоменклатураКод: String(r?.Номенклатура_Key || '').trim() || artLine,
						НоменклатураПроизводитель: undefined,
						НоменклатураПроизводительКод: undefined,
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

		const contacts = await this.odataKaWww
			.getRepository<any>('Catalog_КонтактныеЛицаПартнеров' as any)
			.findBy({ Owner_Key: partnerKey } as any, {
				select: ['Description', 'ДолжностьПоВизитке'] as any,
			})
			.getResults();

		return (contacts ?? []).map((contact: any) => {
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
