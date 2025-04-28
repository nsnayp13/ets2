import { Injectable, computed, signal } from '@angular/core';
import { DxgridUseCase } from './services/dxgrid.use-case';

@Injectable({ providedIn: 'root' })
export class DxgridStore {
	private readonly _items = signal<any[]>([]);
	private readonly _loading = signal(false);

	readonly items = computed(() => this._items());
	readonly loading = computed(() => this._loading());

	constructor(private readonly useCase: DxgridUseCase) {}

	load(): void {
		this._loading.set(true);
		this.useCase.load().subscribe({
			next: (res: any) => {
				this._items.set(res.data.Dxgrid);
				this._loading.set(false);
			},
			error: () => this._loading.set(false),
		});
	}

	add(input: any): void {
		this.useCase.create(input).subscribe({
			next: () => this.load(),
		});
	}

	update(id: string, input: any): void {
		this.useCase.update(id, input).subscribe({
			next: () => this.load(),
		});
	}

	remove(id: string): void {
		this.useCase.delete(id).subscribe({
			next: () => this.load(),
		});
	}
}
