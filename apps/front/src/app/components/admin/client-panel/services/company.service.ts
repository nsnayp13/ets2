import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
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
		this.store.setLoading(true);
		this.queryRef = this.apollo.watchQuery<{ company: CompanyOutput[] }, { id: number }>({
			query: GET_COMPANY_BY_ID,
			variables: { id: companyId },
			fetchPolicy: 'network-only',
			errorPolicy: 'all',
		});

		this.queryRef.valueChanges.subscribe(result => {
			this.store.setData(result.data?.company ?? []);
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
