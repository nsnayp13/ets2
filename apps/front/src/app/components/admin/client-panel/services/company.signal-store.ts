import { computed } from '@angular/core';
import { CompanyOutput } from '@common/back-gql/graphql';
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
		setData(data: CompanyOutput[]) {
			let itemsArray: CompanyOutput[] = [];

			if (Array.isArray(data)) {
				itemsArray = data;
			} else if (data && typeof data === 'object') {
				itemsArray = [data];
			}

			patchState(store, {
				items: itemsArray,
				loading: false,
			});
		},

		setLoading(loading: boolean) {
			patchState(store, { loading });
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
