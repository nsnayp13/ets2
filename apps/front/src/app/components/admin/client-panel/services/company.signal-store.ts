import { computed } from '@angular/core';
import { AddressOutput, ClientOutput, CompanyOutput, ContractorOutput } from '@common/back-gql/graphql';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

interface CompanyState {
	items: CompanyOutput[];
	loading: boolean;
}

export const CompanyStore = signalStore(
	{ providedIn: 'root' },
	withState<CompanyState>({
		items: [],
		loading: true,
	}),

	withMethods(store => ({
		setData(data: CompanyOutput[], forceUpdate = false) {
			let itemsArray: CompanyOutput[] = [];

			if (Array.isArray(data)) {
				itemsArray = data;
			} else if (data && typeof data === 'object') {
				itemsArray = [data];
			}

			// Если forceUpdate = true, обновляем стор принудительно
			if (!forceUpdate) {
				// Проверяем, действительно ли данные изменились, чтобы избежать ненужных обновлений
				const currentItems = store.items();
				if (
					Array.isArray(currentItems) &&
					currentItems.length === itemsArray.length &&
					JSON.stringify(currentItems) === JSON.stringify(itemsArray)
				) {
					// Данные не изменились, не обновляем состояние
					return;
				}
			}

			patchState(store, {
				items: itemsArray,
				loading: false,
			});
		},

		/**
		 * Локально добавляет новый адрес к клиенту, чтобы дерево обновилось без полной перезагрузки.
		 * Оптимизировано: возвращает те же ссылки для неизмененных объектов.
		 */
		addAddressToClient(clientId: number, address: AddressOutput) {
			const current = store.items();

			let hasChanges = false;
			const updated = current.map(company => {
				if (!company.clients) {
					return company; // Возвращаем ту же ссылку
				}

				let companyHasChanges = false;
				const updatedClients = company.clients.map((client: ClientOutput) => {
					const numericClientId =
						typeof client.id === 'string' ? parseInt(client.id, 10) : client.id;
					if (numericClientId !== clientId) {
						return client; // Возвращаем ту же ссылку для неизмененного клиента
					}

					const existingAddresses = client.addresses ?? [];
					// Проверяем, нет ли уже адреса с таким id (чтобы избежать дубликатов)
					const addressId =
						typeof address.id === 'string' ? address.id : String(address.id);
					const exists = existingAddresses.some(
						addr =>
							(typeof addr.id === 'string' ? addr.id : String(addr.id)) === addressId,
					);
					if (exists) {
						return client; // Адрес уже существует, возвращаем ту же ссылку
					}

					hasChanges = true;
					companyHasChanges = true;
					return {
						...client,
						addresses: [...existingAddresses, address],
					};
				});

				// Если компания не изменилась, возвращаем ту же ссылку
				if (!companyHasChanges) {
					return company;
				}

				return {
					...company,
					clients: updatedClients,
				};
			});

			// Обновляем стор только если были изменения
			if (hasChanges) {
				patchState(store, {
					items: updated,
				});
			}
		},

		/**
		 * Локально добавляет нового контрагента к клиенту, чтобы он появился в дереве сразу.
		 */
		addContractorToClient(clientId: number, contractor: ContractorOutput) {
			const current = store.items();
			let hasChanges = false;
			const updated = current.map(company => {
				if (!company.clients) return company;

				let companyHasChanges = false;
				const updatedClients = company.clients.map((client: ClientOutput) => {
					const numericClientId =
						typeof client.id === 'string' ? parseInt(client.id, 10) : client.id;
					if (numericClientId !== clientId) return client;

					const existingContractors = client.contractors ?? [];
					const contractorId = contractor.id;
					const exists = existingContractors.some(c => c.id === contractorId);
					if (exists) return client;

					hasChanges = true;
					companyHasChanges = true;
					return {
						...client,
						contractors: [...existingContractors, contractor],
					};
				});

				if (!companyHasChanges) return company;
				return {
					...company,
					clients: updatedClients,
				};
			});

			if (hasChanges) {
				patchState(store, { items: updated });
			}
		},

		/**
		 * Локально обновляет адрес у клиента, чтобы дерево обновилось без полной перезагрузки.
		 * Оптимизировано: возвращает те же ссылки для неизмененных объектов.
		 */
		updateAddressInClient(clientId: number, address: AddressOutput) {
			const current = store.items();

			let hasChanges = false;
			const updated = current.map(company => {
				if (!company.clients) {
					return company; // Возвращаем ту же ссылку
				}

				let companyHasChanges = false;
				const updatedClients = company.clients.map((client: ClientOutput) => {
					const numericClientId =
						typeof client.id === 'string' ? parseInt(client.id, 10) : client.id;
					if (numericClientId !== clientId) {
						return client; // Возвращаем ту же ссылку для неизмененного клиента
					}

					const existingAddresses = client.addresses ?? [];
					const addressId =
						typeof address.id === 'string' ? address.id : String(address.id);

					// Проверяем, изменился ли адрес
					const existingAddress = existingAddresses.find(addr => {
						const addrId = typeof addr.id === 'string' ? addr.id : String(addr.id);
						return addrId === addressId;
					});

					// Если адрес не найден или не изменился, возвращаем ту же ссылку
					if (!existingAddress) {
						return client;
					}

					// Проверяем, действительно ли адрес изменился (простое сравнение по ссылке)
					if (existingAddress === address) {
						return client; // Адрес не изменился, возвращаем ту же ссылку
					}

					hasChanges = true;
					companyHasChanges = true;
					const updatedAddresses = existingAddresses.map(addr => {
						const addrId = typeof addr.id === 'string' ? addr.id : String(addr.id);
						return addrId === addressId ? address : addr; // Возвращаем ту же ссылку для неизмененных адресов
					});

					return {
						...client,
						addresses: updatedAddresses,
					};
				});

				// Если компания не изменилась, возвращаем ту же ссылку
				if (!companyHasChanges) {
					return company;
				}

				return {
					...company,
					clients: updatedClients,
				};
			});

			// Обновляем стор только если были изменения
			if (hasChanges) {
				patchState(store, {
					items: updated,
				});
			}
		},

		setLoading(loading: boolean) {
			patchState(store, { loading });
		},

		/**
		 * Находит clientId для адреса, ища клиента, у которого есть адрес с таким id.
		 */
		findClientIdByAddressId(addressId: string | number): number | null {
			const current = store.items();
			const addressIdStr = typeof addressId === 'string' ? addressId : String(addressId);

			for (const company of current) {
				if (!company.clients) {
					continue;
				}

				for (const client of company.clients) {
					const addresses = client.addresses ?? [];
					const found = addresses.some(addr => {
						const addrId = typeof addr.id === 'string' ? addr.id : String(addr.id);
						return addrId === addressIdStr;
					});

					if (found) {
						const clientId =
							typeof client.id === 'string' ? parseInt(client.id, 10) : client.id;
						return clientId;
					}
				}
			}

			return null;
		},
	})),

	withComputed(({ items }) => ({
		safeItems: computed(() => {
			const value = items();

			if (Array.isArray(value)) {
				return value;
			}

			if (value && typeof items === 'object') {
				return [value];
			}

			return [];
		}),
	})),
);
