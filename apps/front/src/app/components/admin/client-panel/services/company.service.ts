import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { distinctUntilChanged } from 'rxjs';
import { CompanyStore } from './company.signal-store';
import { AddressOutput, CompanyOutput } from '@common/back-gql/graphql';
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
		this.queryRef.valueChanges
			.pipe(
				distinctUntilChanged((prev, curr) => {
					// Сравниваем данные, чтобы избежать обновлений при одинаковых данных
					return JSON.stringify(prev.data) === JSON.stringify(curr.data);
				}),
			)
			.subscribe(result => {
				if (result.data?.company) {
					this.store.setData(result.data.company);
				}
				this.store.setLoading(false);
			});
	}

	async refetch() {
		if (!this.queryRef) {
			return;
		}
		try {
			const result = await this.queryRef.refetch();
			// Обновляем стор с новыми данными после refetch
			if (result.data?.company) {
				this.store.setData(result.data.company);
			}
		} catch (error) {
			logger.error(error);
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
