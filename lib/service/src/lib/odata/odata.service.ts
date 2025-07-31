import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';
import { OdataRegisterResponseDto } from './models/odata-register.response.model';

@Injectable()
export class ODataService {
	private readonly logger = new Logger(ODataService.name);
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
			`$top=20&` +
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
