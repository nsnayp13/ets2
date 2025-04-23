// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactsFacade } from './services/contacts.facade';
import { ContactsUseCase } from './services/contacts.use-case';
import { ContactsStore } from './contacts.store';
import { CommonModule } from '@angular/common';
import { ContactsTabsComponent } from '@app/shared/modules/contacts-tabs/contacts-tabs.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsTabsComponent],
	providers: [ContactsStore, ContactsFacade, ContactsUseCase],
	templateUrl: './contacts.component.html',
	styleUrls: ['./contacts.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComponent {
	readonly facade = inject(ContactsFacade);
	readonly items$ = this.facade.items$;
	readonly Contacts$ = this.facade.getContacts$(); //graphql

	ngOnInit() {
		this.facade.create('w'); // загружаем данные из стора

		this.facade.items$.subscribe(contacts => {
			console.log('contacts', contacts);
		});

		this.facade.load(); // загружаем данные из стора
		this.facade.loadContacts(); // загружаем данные из потока
	}
}
