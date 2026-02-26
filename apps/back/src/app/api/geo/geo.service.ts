import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DadataConfig } from '@ets/config';
import { DepartmentRepository } from '@ets/service';
import { DepartmentOutputMapper } from '../department/department-output.mapper';

const DADATA_IPLOCATE_URL = 'https://suggestions.dadata.ru/suggestions/api/4_1/rs/iplocate/address';

interface DadataDetectByIpResponse {
	location?: {
		data?: {
			city?: string;
			region?: string;
			region_with_type?: string;
		};
		value?: string;
	};
}

export interface CityByIpResult {
	city: string | null;
}

@Injectable()
export class GeoService {
	private readonly logger = new Logger(GeoService.name);

	constructor(
		private readonly httpService: HttpService,
		private readonly dadataConfig: DadataConfig,
		private readonly departmentRepo: DepartmentRepository,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
	) {}

	/**
	 * Определение города по IP через Dadata API (запасной вариант для фронта).
	 */
	async getCityByIp(ip: string): Promise<CityByIpResult> {
		if (!ip || ip === '::1' || ip === '127.0.0.1') {
			return { city: null };
		}
		try {
			const url = `${DADATA_IPLOCATE_URL}?ip=${encodeURIComponent(ip)}`;
			const response = await firstValueFrom(
				this.httpService.get<DadataDetectByIpResponse>(url, {
					headers: {
						Authorization: `Token ${this.dadataConfig.token}`,
						'Content-Type': 'application/json',
					},
					timeout: 5000,
				}),
			);
			const data = response.data;
			const raw =
				data?.location?.data?.city ??
				data?.location?.value?.replace(/^г\s+/i, '').trim();
			return { city: raw && raw.length > 0 ? raw : null };
		} catch (err) {
			this.logger.warn(`Dadata detectAddressByIp failed for ip=${ip}: ${(err as Error).message}`);
			return { city: null };
		}
	}

	/**
	 * Список подразделений для выбора города на сайте (публичный, без авторизации).
	 */
	async getDepartmentsPublic() {
		const entities = await this.departmentRepo.findAll();
		return entities.map(e => this.departmentOutputMapper.entityToOutput(e));
	}
}
