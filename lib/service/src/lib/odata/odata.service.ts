import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';

interface ODataQueryParams {
	top?: number;
	filter?: string;
	orderby?: string;
	select?: string[];
	format?: 'json';
}

@Injectable()
export class ODataService {
	private readonly logger = new Logger(ODataService.name);
	private readonly auth: string;

	constructor(private readonly httpService: HttpService) {
		this.auth = 'Basic ' + Buffer.from(`admin:123`).toString('base64');
	}

	async getStockRecords(warehouseKey: string, lastDate: Date): Promise<any[]> {
		const query: ODataQueryParams = {
			top: 500, // Пагинация по 500 записей
			format: 'json',
			filter: this.buildFilter(warehouseKey, lastDate),
			orderby: 'Period desc',
			select: ['Period', 'id', 'Номенклатура_Key', 'Количество'],
		};

		const url = this.buildUrl('AccumulationRegister_ОстаткиТоваровКомпании_RecordType', query);

		const config: AxiosRequestConfig = {
			method: 'get',
			url,
			headers: { Authorization: this.auth },
			timeout: 10000,
		};

		this.logger.debug(`Fetching OData from ${url}`);
		return this.fetchWithPagination(config);
	}

	private buildFilter(warehouseKey: string, lastDate: Date): string {
		const formattedDate = lastDate.toISOString().split('.')[0] + 'Z';
		return [
			`СкладКомпании_Key eq guid'${warehouseKey}'`,
			`Period gt datetime'${formattedDate}'`,
		].join(' and ');
	}

	private buildUrl(entity: string, params: ODataQueryParams): string {
		const baseUrl = `http://10.0.20.157/alfaavto_prodservis/odata/standard.odata`;
		const url = new URL(`${baseUrl}/${entity}`);

		if (params.top) url.searchParams.append('$top', params.top.toString());
		if (params.filter) url.searchParams.append('$filter', params.filter);
		if (params.orderby) url.searchParams.append('$orderby', params.orderby);
		if (params.format) url.searchParams.append('$format', params.format);
		if (params.select) url.searchParams.append('$select', params.select.join(','));

		return url.toString();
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
