import { Injectable, computed, signal } from '@angular/core';
import { DxgridStore } from '../dxgrid.store';
import { DxgridUseCase } from './dxgrid.use-case';
import { Partner } from '../../../../../../../../../apps/common/back-gql/graphql';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DxgridFacade {
	constructor(
		private store: DxgridStore,
		private getAllDxgrid: DxgridUseCase,
	) {}

	// Сигналы из стора
	readonly items = this.store.items;
	readonly loading = this.store.loading;

	private readonly Dxgrid$ = new BehaviorSubject<Partner[]>([]);

	// Локальный сигнал для получения данных напрямую
	private readonly Dxgrid = signal<Partner[]>([]);

	// Доступ к сигналу
	readonly DxgridSignal = computed(() => this.Dxgrid()); // только для чтения

	// Методы стора компонента
	load() {
		this.store.load();
	}

	create(input: any) {
		this.store.add(input);
	}

	update(id: string, input: any) {
		this.store.update(id, input); // было { id, input }
	}

	delete(id: string) {
		this.store.remove(id);
	}

	// Получение данных из stora
	// loadDxgrid() {
	//   this.getAllDxgrid.execute().subscribe((data: Partner[]) => {
	//     console.log('loadDxgrid facade', data);
	//     this.Dxgrid.set(data);
	//   });
	// }

	// Получение данных из qraphql
	loadDxgrid() {
		this.getAllDxgrid.execute().subscribe((Dxgrid: Partner[]) => {
			console.log('loadDxgrid facade', Dxgrid);

			this.Dxgrid$.next(Dxgrid);
		});
	}

	getDxgrid$() {
		return this.Dxgrid$.asObservable();
	}
}
