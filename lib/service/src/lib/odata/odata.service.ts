import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';
import { OdataRegisterResponseDto } from './models/odata-register.response.model';

@Injectable()
export class OdataService {
	private readonly logger = new Logger(OdataService.name);
	private readonly auth: string;

	constructor(private readonly httpService: HttpService) {
		this.auth = 'Basic ' + Buffer.from(`admin:123`).toString('base64');
	}

	async getRegisterRecords(lastDate: Date): Promise<OdataRegisterResponseDto[]> {
		const formattedDate = new Date(
			Date.UTC(
				lastDate.getUTCFullYear(),
				lastDate.getUTCMonth(),
				lastDate.getUTCDate(),
				lastDate.getUTCHours() + 3,
				lastDate.getUTCMinutes(),
				lastDate.getUTCSeconds(),
			),
		)
			.toISOString()
			.replace('Z', '');

		const filter = [`Period gt datetime'${formattedDate}'`].join(' and ');

		const encodedFilter = encodeURIComponent(filter);

		const selectFields = ['Period', 'Номенклатура_Key', 'СкладКомпании_Key'].join(',');

		const url =
			`http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/` +
			`AccumulationRegister_ОстаткиТоваровКомпании_RecordType?` +
			`$format=json&` +
			`$filter=${encodedFilter}&` +
			`$select=${encodeURIComponent(selectFields)}&` +
			`$orderby=Period%20asc`;

		const config: AxiosRequestConfig = {
			method: 'get',
			url,
			headers: { Authorization: this.auth },
			timeout: 10000,
		};

		this.logger.debug(`Fetching OData from ${url}`);
		return this.fetchWithPagination(config);
	}

	async getBalancesForItems(
		items: { nomenclatureKey: string; warehouseKey: string }[],
	): Promise<Record<string, any>> {
		const BATCH_SIZE = 6; // 7 - работает, 8 - слишком длинная ссылка
		const batches: { nomenclatureKey: string; warehouseKey: string }[][] = [];

		for (let i = 0; i < items.length; i += BATCH_SIZE) {
			batches.push(items.slice(i, i + BATCH_SIZE));
		}

		const allBalances: Record<string, any> = {};

		for (const batch of batches) {
			try {
				const filterConditions = batch
					.map(
						item =>
							`(Номенклатура_Key eq guid'${item.nomenclatureKey}' and СкладКомпании_Key eq guid'${item.warehouseKey}')`,
					)
					.join(' or ');

				const encodedFilter = encodeURIComponent(filterConditions);
				const url =
					`http://10.0.20.157//alfaavto_prodservis/odata/standard.odata/` +
					`AccumulationRegister_ОстаткиТоваровКомпании/Balance?` +
					`$format=json&` +
					`$filter=${encodedFilter}`;

				const config: AxiosRequestConfig = {
					method: 'get',
					url,
					headers: { Authorization: this.auth },
					timeout: 30000,
				};

				this.logger.debug(`URL: ${url}`);

				this.logger.debug(`Fetching balances batch (${batch.length} items)`);
				const response = await firstValueFrom(this.httpService.request(config));

				response.data.value.forEach(item => {
					const key = `${item.Номенклатура_Key}_${item.СкладКомпании_Key}`;
					allBalances[key] = {
						quantityBalance: item.КоличествоBalance,
						reserveBalance: item.РезервBalance,
						sumBalance: item.СуммаРознBalance,
					};
				});

				this.logger.debug(`Received ${response.data.value.length} records for batch`);
			} catch (error) {
				this.logger.error(`Failed to get balances for batch: ${error.message}.`);
				// Можно добавить повторные попытки для пакета
			}
		}
		return allBalances;
	}

	private async fetchWithPagination(
		config: AxiosRequestConfig,
	): Promise<OdataRegisterResponseDto[]> {
		let records: any[] = [];
		let nextUrl: string | null = config.url || '';

		while (nextUrl) {
			try {
				const response = await firstValueFrom(
					this.httpService.request({ ...config, url: nextUrl }),
				);

				const transformedRecords = response.data.value.map(record => {
					const identityJson = { ...record };
					delete identityJson.Period;
					return {
						dateCreate: record.Period,
						identityJson,
					};
				});

				records = [...records, ...transformedRecords];
				nextUrl = response.data['@odata.nextLink'] || null;

				this.logger.debug(
					`Fetched ${response.data.value.length} records, total: ${records.length}`,
				);
			} catch (error) {
				this.handleODataError(error, nextUrl);
				break;
			}
		}

		return records;
	}

	private handleODataError(error: any, url: string): void {
		const errorDetails = {
			url,
			status: error.response?.status,
			data: error.response?.data,
			message: error.message,
		};

		this.logger.error('OData request failed', errorDetails);
		throw new Error(`OData request failed: ${error.message}`);
	}
}
