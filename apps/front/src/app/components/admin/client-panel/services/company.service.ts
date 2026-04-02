import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { distinctUntilChanged } from 'rxjs';
import { CompanyStore } from './company.signal-store';
import { AddressOutput, CompanyOutput, ContractorOutput } from '@common/back-gql/graphql';
import { GET_COMPANY_BY_ID } from '../graphql/company.graphql';
import { logger } from 'nx/src/utils/logger';

@Injectable({ providedIn: 'root' })
export class CompanyService {
	private apollo = inject(Apollo);
	private store = inject(CompanyStore);
	private queryRef: QueryRef<{ company: CompanyOutput[] }, { id: number }> | undefined;

	initQuery(companyId: number) {
		// Если запрос уже инициализирован с тем же companyId, не создаем новый
		if (this.queryRef) {
			const currentVariables = this.queryRef.variables;
			if (currentVariables?.id === companyId) {
				// Запрос уже существует для этого companyId, просто обновляем данные если нужно
				return;
			}
		}

		this.store.setLoading(true);
		this.queryRef = this.apollo.watchQuery<{ company: CompanyOutput[] }, { id: number }>({
			query: GET_COMPANY_BY_ID,
			variables: { id: companyId },
			fetchPolicy: 'cache-and-network', // Изменено с network-only для уменьшения запросов
			errorPolicy: 'all',
		});

		// Используем distinctUntilChanged для предотвращения повторных обновлений
		// Но только для автоматических обновлений, не для refetch
		this.queryRef.valueChanges
			.pipe(
				distinctUntilChanged((prev, curr) => {
					// Сравниваем данные, чтобы избежать обновлений при одинаковых данных
					// Но пропускаем обновления если это результат refetch (который мы обрабатываем отдельно)
					return JSON.stringify(prev.data) === JSON.stringify(curr.data);
				}),
			)
			.subscribe(result => {
				if (result.data?.company) {
					// Для автоматических обновлений не принуждаем обновление
					this.store.setData(result.data.company, false);
				}
				this.store.setLoading(false);
			});
	}

	async refetch(forceUpdate = false) {
		if (!this.queryRef) {
			logger.warn('[CompanyService] refetch called but queryRef is not initialized');
			return;
		}

		const companyId = this.queryRef.variables?.id ?? 0;
		if (!companyId) {
			logger.warn('[CompanyService] refetch called but companyId is not available');
			return;
		}

		try {
			logger.info(
				`[CompanyService] refetching company data: companyId=${companyId}, forceUpdate=${forceUpdate}`,
			);

			// Используем queryRef.refetch() чтобы обновить valueChanges и кэш
			// Это гарантирует, что подписчики valueChanges получат обновление
			const result = await this.queryRef.refetch();

			// Обновляем стор с новыми данными после refetch
			if (result?.data?.company) {
				const clientsCount = result.data.company[0]?.clients?.length ?? 0;
				logger.info(
					`[CompanyService] refetch successful: companyId=${companyId}, clientsCount=${clientsCount}`,
				);
				// Принудительно обновляем стор, если forceUpdate = true
				// Это гарантирует обновление даже если valueChanges не сработал из-за distinctUntilChanged
				this.store.setData(result.data.company, forceUpdate);
			} else {
				logger.warn(`[CompanyService] refetch returned no data: companyId=${companyId}`);
			}
		} catch (error) {
			logger.error(`[CompanyService] refetch error: ${error}`);
		}
	}

	/**
	 * Локально добавляем созданный адрес к клиенту в сторе,
	 * чтобы он сразу появился в дереве без ожидания refetch.
	 */
	addAddressToClient(clientId: number, address: AddressOutput) {
		this.store.addAddressToClient(clientId, address);
	}

	/**
	 * Локально добавляем созданного контрагента к клиенту в сторе,
	 * чтобы он сразу появился в дереве.
	 */
	addContractorToClient(clientId: number, contractor: ContractorOutput) {
		this.store.addContractorToClient(clientId, contractor);
	}

	/**
	 * Локально обновляет адрес у клиента в сторе,
	 * чтобы дерево обновилось без полной перезагрузки.
	 */
	updateAddressInClient(clientId: number, address: AddressOutput) {
		this.store.updateAddressInClient(clientId, address);
	}

	/**
	 * Находит clientId для адреса.
	 */
	findClientIdByAddressId(addressId: string | number): number | null {
		return this.store.findClientIdByAddressId(addressId);
	}
}
