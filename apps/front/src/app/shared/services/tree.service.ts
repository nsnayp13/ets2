import { computed, inject, Injectable } from '@angular/core';
import { TreeStore } from '../signal-store/tree.signal-store';

@Injectable({
	providedIn: 'root',
})
export class TreeService {
	private readonly store = inject(TreeStore);

	levels = computed(() => this.store.levels());
	loading = computed(() => this.store.loading());
	error = computed(() => this.store.error());

	setParams(params: { limit?: number | null; productId?: string | null }) {
		this.store.setParams(params);
	}

	load(params?: { limit?: number | null; productId?: string | null }) {
		this.store.load(params);
	}
}
