import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { RefundRequestEntity } from '@ets/service';
import type {
	FindUpdsRawResponse,
	RawUpdDocument,
	RawUpdContact,
} from './model/find-upds/find-upds.mapper';

const WSDL = 'http://10.0.20.157/alfaavto_prodservis/ws/ets2.1cws?wsdl';

/** Ответ 1С ЦепочкаСчётФактур: сырая структура (УПД/Контакты могут быть одним объектом или массивом). */
interface FindUpdsRawResult {
	УПД?: unknown | unknown[];
	Контакты?: { Список?: unknown | unknown[] };
}

@Injectable()
export class Upd1cService {
	private readonly logger = new Logger(Upd1cService.name);

	constructor(private readonly em: EntityManager) {}

	/**
	 * Вызов 1С SOAP ЦепочкаСчётФактур: УПД и контакты по контрагенту и периоду.
	 * Возвращает ответ в виде, как отдаёт 1С (кириллица). Маппинг в Latin — в резолвере.
	 */
	async findUpds(
		contractorCode: string,
		dateBegin: Date,
		dateEnd: Date,
	): Promise<FindUpdsRawResponse> {
		const soap = require('soap');
		let client: any;
		try {
			const auth = Buffer.from('admin:123').toString('base64');
			client = await soap.createClientAsync(WSDL, {
				wsdl_headers: { Authorization: `Basic ${auth}` },
				trace: true,
				features: 0x00000001,
			});
			const BasicAuthSecurity = soap.BasicAuthSecurity || soap.security?.BasicAuthSecurity;
			if (BasicAuthSecurity) {
				client.setSecurity(new BasicAuthSecurity('admin', '123'));
			}
			client.addHttpHeader('Content-Type', 'text/xml; charset=utf-8');
		} catch (error) {
			const msg = error instanceof Error ? error.message : String(error);
			this.logger.error(`Ошибка подключения к SOAP 1С: ${msg}`);
			throw new BadRequestException(`Ошибка подключения к 1С: ${msg}`);
		}

		const params = {
			Контрагент: contractorCode,
			ДатаНачала: dateBegin.toISOString(),
			ДатаОкончания: dateEnd.toISOString(),
		};

		const methodName = 'ЦепочкаСчётФактур';
		if (!client[methodName]) {
			throw new BadRequestException(`Метод ${methodName} не найден в SOAP клиенте`);
		}

		// Перехват SOAPAction для кириллического имени метода (как в contractor.service)
		const originalRequest = (client as any).request;
		if (originalRequest) {
			(client as any).request = function (options: any, callback: any) {
				if (
					options?.headers?.SOAPAction &&
					/[А-Яа-яЁё]/.test(String(options.headers.SOAPAction))
				) {
					options.headers.SOAPAction = '""';
				}
				return originalRequest.call(this, options, callback);
			};
		}
		(client as any).addHttpHeader?.('SOAPAction', '""');

		let raw: FindUpdsRawResult;
		try {
			const response = await new Promise<any>((resolve, reject) => {
				client[methodName](params, (err: any, result: any) => {
					if (err) reject(err);
					else resolve(result);
				});
			});
			const ret = response?.return;
			if (!ret) {
				return { УПД: [], Контакты: { Список: [] } };
			}
			raw = ret as FindUpdsRawResult;
		} catch (error) {
			const msg = error instanceof Error ? error.message : String(error);
			this.logger.error(`Ошибка вызова ЦепочкаСчётФактур: ${msg}`);
			throw new BadRequestException(`Ошибка 1С при получении УПД: ${msg}`);
		}

		let updsList: RawUpdDocument[] = Array.isArray(raw.УПД)
			? (raw.УПД as RawUpdDocument[])
			: raw.УПД
				? [raw.УПД as RawUpdDocument]
				: [];
		// Убрать дочерние документы (оставить только родительские по НомерИсходногоДокумента/ДатаИсходногоДокумента)
		updsList = updsList.filter(doc => {
			const foundAsParent = updsList.find(
				item =>
					doc.НомерУПД === item.НомерИсходногоДокумента &&
					doc.ДатаУПД === item.ДатаИсходногоДокумента,
			);
			return !foundAsParent;
		});
		updsList.sort((a, b) => (a.ДатаУПД > b.ДатаУПД ? -1 : 1));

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

		let contactsList: RawUpdContact[] = [];
		if (raw.Контакты?.Список) {
			contactsList = Array.isArray(raw.Контакты.Список)
				? (raw.Контакты.Список as RawUpdContact[])
				: [raw.Контакты.Список as RawUpdContact];
		}

		return {
			УПД: updsList,
			Контакты: { Список: contactsList },
		};
	}
}
