import { computed, inject, Injectable } from '@angular/core';
import { TreeStore } from '../signal-store/tree.signal-store';

export interface TreeParams {
	limit?: number | null;
	productId?: string | null;
	hitId?: number | null;
}

@Injectable({
	providedIn: 'root',
})
export class TreeService {
	private readonly store = inject(TreeStore);

	levels = computed(() => this.store.levels());
	loading = computed(() => this.store.loading());
	error = computed(() => this.store.error());

	setParams(params: TreeParams) {
		this.store.setParams(params);
	}

	load(params?: TreeParams) {
		this.store.load(params);
	}
}
