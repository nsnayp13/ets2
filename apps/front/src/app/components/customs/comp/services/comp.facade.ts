import { Injectable } from '@angular/core';
import { CompStore } from '../comp.store';
import { BehaviorSubject } from 'rxjs';
import { CompUseCase } from './comp.use-case';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class CompFacade {
	readonly items$ = this.store.items$;
	readonly loading$ = this.store.loading$;

	private readonly Comp$ = new BehaviorSubject<Partner[]>([]);

	constructor(
		private store: CompStore,
		private getAllComp: CompUseCase,
	) {}

	// Работа со стором
	load() {
		this.store.load();
	}

	create(input: any) {
		this.store.add(input);
	}

	update(id: string, input: any) {
		this.store.update({ id, input });
	}

	delete(id: string) {
		this.store.remove(id);
	}

	// Получение данных из qraphql
	loadComp() {
		// Заменить Any
		this.getAllComp.execute().subscribe((Comp: any) => {
			console.log('loadComp facade', Comp);

			this.Comp$.next(Comp);
		});
	}

	getComp$() {
		return this.Comp$.asObservable();
	}
}
