import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';

@Injectable()
export class ODataService {
	private readonly logger = new Logger(ODataService.name);
	private readonly auth: string;

	constructor(private readonly httpService: HttpService) {
		this.auth = 'Basic ' + Buffer.from(`admin:123`).toString('base64');
	}

	async getRegisterRecords(lastDate: Date): Promise<any[]> {
		//const url = `http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/AccumulationRegister_%D0%9E%D1%81%D1%82%D0%B0%D1%82%D0%BA%D0%B8%D0%A2%D0%BE%D0%B2%D0%B0%D1%80%D0%BE%D0%B2%D0%9A%D0%BE%D0%BC%D0%BF%D0%B0%D0%BD%D0%B8%D0%B8_RecordType?$top=100&$format=json&$filter=%D0%A1%D0%BA%D0%BB%D0%B0%D0%B4%D0%9A%D0%BE%D0%BC%D0%BF%D0%B0%D0%BD%D0%B8%D0%B8_Key%20eq%20guid%2791889715-4212-11e8-80ef-00155d0a0c03%27%20andPeriod%20le%20datetime%27${lastDate.toISOString().split('T')[0]}%27&$select=Period&$orderby=Period%20desc`;

		const formattedDate = lastDate.toISOString().replace('Z', '');

		// Формируем фильтр с правильным синтаксисом
		const filter = [
			"СкладКомпании_Key eq guid'91889715-4212-11e8-80ef-00155d0a0c03'",
			`Period gt datetime'${formattedDate}'`,
		].join(' and ');

		const encodedFilter = encodeURIComponent(filter);

		const url =
			`http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/` +
			`AccumulationRegister_ОстаткиТоваровКомпании_RecordType?` +
			`$top=10&` +
			`$format=json&` +
			`$filter=${encodedFilter}&` +
			`$select=Period&` +
			`$orderby=Period asc`;

		const config: AxiosRequestConfig = {
			method: 'get',
			url,
			headers: { Authorization: this.auth },
			timeout: 10000,
		};

		this.logger.debug(`Fetching OData from ${url}`);
		return this.fetchWithPagination(config);
	}

	private async fetchWithPagination(config: AxiosRequestConfig): Promise<any[]> {
		let records: any[] = [];
		let nextUrl: string | null = config.url || '';

		while (nextUrl) {
			try {
				const response = await firstValueFrom(
					this.httpService.request({ ...config, url: nextUrl }),
				);

				records = [...records, ...response.data.value];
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
