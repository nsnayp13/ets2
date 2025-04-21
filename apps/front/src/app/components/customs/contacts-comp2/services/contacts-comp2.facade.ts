import { Injectable } from '@angular/core';
import { ContactsComp2Store } from '../contacts-comp2.store';
import { BehaviorSubject } from 'rxjs';
import { ContactsComp2UseCase } from './contacts-comp2.use-case';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ContactsComp2Facade {
	readonly items$ = this.store.items$;
	readonly loading$ = this.store.loading$;

	private readonly ContactsComp2$ = new BehaviorSubject<Partner[]>([]);

	constructor(
		private store: ContactsComp2Store,
		private getAllContactsComp2: ContactsComp2UseCase,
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
	loadContactsComp2() {
		// Заменить Any
		this.getAllContactsComp2.execute().subscribe((ContactsComp2: any) => {
			console.log('loadContactsComp2 facade', ContactsComp2);

			this.ContactsComp2$.next(ContactsComp2);
		});
	}

	getContactsComp2$() {
		return this.ContactsComp2$.asObservable();
	}
}
