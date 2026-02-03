import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DadataConfig } from '@ets/config';

/**
 * Интерфейс ответа от dadata API
 */
interface DadataSuggestion {
	value: string;
	data: {
		inn?: string;
		kpp?: string;
		name?: {
			full_with_opf?: string;
		};
		type?: 'LEGAL' | 'INDIVIDUAL';
		address?: {
			data?: {
				source?: string;
			};
			unrestricted_value?: string;
		};
	};
}

interface DadataResponse {
	suggestions: DadataSuggestion[];
}

/**
 * Интерфейс для данных контрагента из dadata
 */
export interface DadataContractorData {
	id: null;
	title: string;
	fullName: string;
	inn: string;
	kpp: string;
	address: string;
	typeId: number; // 1 для LEGAL, 2 для INDIVIDUAL
}

/**
 * Dadata Service - Сервис для работы с dadata API
 *
 * @description Сервис для поиска контрагентов через dadata API.
 * Преобразует данные из dadata в формат, совместимый с ContractorOutput.
 */
@Injectable()
export class DadataService {
	private readonly logger = new Logger(DadataService.name);

	constructor(
		private readonly httpService: HttpService,
		private readonly dadataConfig: DadataConfig,
	) {}

	/**
	 * Поиск контрагентов по ИНН или названию через dadata API
	 *
	 * @param query - Поисковый запрос (ИНН или название)
	 * @returns Массив данных контрагентов из dadata
	 */
	async searchContractors(query: string): Promise<DadataContractorData[]> {
		if (!query || query.trim().length === 0) {
			return [];
		}

		const trimmedQuery = query.trim();
		this.logger.debug(`Поиск контрагентов в dadata по запросу: ${trimmedQuery}`);

		try {
			const response = await firstValueFrom(
				this.httpService.post<DadataResponse>(
					this.dadataConfig.baseUrl,
					{ query: trimmedQuery },
					{
						headers: {
							'Content-Type': 'application/json',
							Accept: 'application/json',
							Authorization: `Token ${this.dadataConfig.token}`,
						},
					},
				),
			);

			if (!response.data?.suggestions) {
				this.logger.debug(
					`dadata вернул пустой массив suggestions для запроса: ${trimmedQuery}`,
				);
				return [];
			}

			const allSuggestions = response.data.suggestions;

			this.logger.debug(
				`dadata вернул ${allSuggestions.length} результатов для запроса: ${trimmedQuery}`,
			);

			return allSuggestions.map(item => this.mapDadataToContractor(item));
		} catch (error) {
			this.logger.error(
				`Ошибка при запросе к dadata API для запроса "${trimmedQuery}": ${error.message}`,
				error.stack,
			);
			if (error.response) {
				this.logger.error(
					`dadata API ответил со статусом ${error.response.status}:`,
					error.response.data,
				);
			}
			return [];
		}
	}

	/**
	 * Преобразование типа контрагента из dadata в typeId
	 *
	 * @param type - Тип контрагента из dadata
	 * @returns typeId (1 для LEGAL, 2 для INDIVIDUAL)
	 */
	private mapContractorType(type: 'LEGAL' | 'INDIVIDUAL' | undefined): number {
		if (type === 'LEGAL') {
			return 1;
		}
		if (type === 'INDIVIDUAL') {
			return 2;
		}
		// По умолчанию считаем юрлицом, если тип не указан
		return 1;
	}

	/**
	 * Преобразование данных из dadata в формат контрагента
	 *
	 * @param item - Элемент из ответа dadata
	 * @returns Данные контрагента
	 */
	private mapDadataToContractor(item: DadataSuggestion): DadataContractorData {
		// Как в siteapi: address = unrestricted_value || source || ''
		const address =
			item.data?.address?.unrestricted_value ||
			item.data?.address?.data?.source ||
			'';

		return {
			id: null,
			title: item.value || '',
			fullName: item.data?.name?.full_with_opf || '',
			inn: item.data?.inn || '',
			kpp: item.data?.kpp || '',
			address: address,
			typeId: this.mapContractorType(item.data?.type),
		};
	}
}
