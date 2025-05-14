import { Injectable } from '@angular/core';
import { ContactsCompStore } from '../contacts-comp.store';
import { BehaviorSubject } from 'rxjs';
import { ContactsCompUseCase } from './contacts-comp.use-case';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ContactsCompFacade {
	readonly items$ = this.store.items$;
	readonly loading$ = this.store.loading$;

	private readonly ContactsComp$ = new BehaviorSubject<Partner[]>([]);

	constructor(
		private store: ContactsCompStore,
		private getAllContactsComp: ContactsCompUseCase,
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
	loadContactsComp() {
		this.getAllContactsComp.execute().subscribe((ContactsComp: any) => {
			console.log('loadContactsComp - ContactsComp', ContactsComp);

			this.ContactsComp$.next(ContactsComp);
		});
	}

	getContactsComp$() {
		return this.ContactsComp$.asObservable();
	}
}
