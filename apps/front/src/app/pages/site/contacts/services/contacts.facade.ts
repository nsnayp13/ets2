import { Injectable } from '@angular/core';
import { ContactsStore } from '../contacts.store';
import { BehaviorSubject } from 'rxjs';
import { ContactsUseCase } from './contacts.use-case';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ContactsFacade {
	readonly items$ = this.store.items$;
	readonly loading$ = this.store.loading$;

	private readonly Contacts$ = new BehaviorSubject<Partner[]>([]);

	constructor(
		private store: ContactsStore,
		private getAllContacts: ContactsUseCase,
	) {}

	// Работа со стором компонета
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
	loadContacts() {
		this.getAllContacts.execute().subscribe((Contacts: Partner[]) => {
			console.log('loadContacts facade', Contacts);

			this.Contacts$.next(Contacts);
		});
	}

	getContacts$() {
		return this.Contacts$.asObservable();
	}
}
