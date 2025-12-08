import { computed, Injectable, signal } from '@angular/core';
import { DxgridStore } from '../dxgrid.store';
import { DxgridUseCase } from './dxgrid.use-case';
import { BehaviorSubject } from 'rxjs';
import { DepartmentOutput } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class DxgridFacade {
	constructor(
		private store: DxgridStore,
		private getAllDxgrid: DxgridUseCase,
	) {}

	// Сигналы из стора
	readonly items = this.store.items;
	readonly loading = this.store.loading;

	private readonly Dxgrid$ = new BehaviorSubject<DepartmentOutput[]>([]);

	// Локальный сигнал для получения данных напрямую
	private readonly Dxgrid = signal<DepartmentOutput[]>([]);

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
	//   this.getAllDxgrid.execute().subscribe((data: DepartmentOutput[]) => {
	//     console.log('loadDxgrid facade', data);
	//     this.Dxgrid.set(data);
	//   });
	// }

	// Получение данных из qraphql
	loadDxgrid() {
		this.getAllDxgrid.execute().subscribe((Dxgrid: DepartmentOutput[]) => {
			// console.log('loadDxgrid facade', Dxgrid);

			this.Dxgrid$.next(Dxgrid);
		});
	}

	getDxgrid$() {
		return this.Dxgrid$.asObservable();
	}
}
