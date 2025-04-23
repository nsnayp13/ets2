import { Injectable, computed, signal } from '@angular/core';
import { ContactsSigStore } from '../contacts-sig.store';
import { ContactsSigUseCase } from './contacts-sig.use-case';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ContactsSigFacade {
	constructor(
		private store: ContactsSigStore,
		private getAllContactsSig: ContactsSigUseCase,
	) {}

	// Сигналы из стора
	readonly items = this.store.items;
	readonly loading = this.store.loading;

	// Локальный сигнал для получения данных напрямую
	private readonly ContactsSig = signal<Partner[]>([]);

	// Доступ к сигналу
	readonly ContactsSigSignal = computed(() => this.ContactsSig()); // только для чтения

	// Методы стора компонента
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

	// Получение данных из GraphQL
	loadContactsSig() {
		this.getAllContactsSig.execute().subscribe((data: Partner[]) => {
			console.log('loadContactsSig facade', data);
			this.ContactsSig.set(data);
		});
	}
}
