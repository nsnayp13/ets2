// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactsCompFacade } from './services/contacts-comp.facade';
import { ContactsCompUseCase } from './services/contacts-comp.use-case';
import { ContactsCompStore } from './contacts-comp.store';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-contacts-comp',
	imports: [CommonModule],
	providers: [ContactsCompStore, ContactsCompFacade, ContactsCompUseCase],
	templateUrl: './contacts-comp.component.html',
	styleUrls: ['./contacts-comp.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsCompComponent {
	readonly facade = inject(ContactsCompFacade);
	readonly items$ = this.facade.items$; // Данные из store
	readonly ContactsComp$ = this.facade.getContactsComp$(); //graphql

	ngOnInit() {
		this.facade.load();

		this.facade.loadContactsComp();

		this.items$.subscribe(contacts => { console.log('333 contacts', contacts)})
		this.ContactsComp$.subscribe(ContactsComp => { console.log('333 ContactsComp$', ContactsComp)})

		// console.log('111 items$', this.items$);
		// console.log('111 ContactsComp$', this.ContactsComp$);
	}
}
