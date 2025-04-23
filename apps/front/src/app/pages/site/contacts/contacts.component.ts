// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactsFacade } from './services/contacts.facade';
import { ContactsUseCase } from './services/contacts.use-case';
import { ContactsStore } from './contacts.store';
import { CommonModule } from '@angular/common';
import { ContactsTabsComponent } from '@app/shared/modules/contacts-tabs/contacts-tabs.component';
import { ContactsSigComponent } from '@app/components/customs/contacts-sig/contacts-sig.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsTabsComponent, ContactsSigComponent],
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
		this.facade.load(); // загружаем данные из стора
		this.facade.loadContacts(); // загружаем данные из потока

		/*this.Contacts$.subscribe((Contacts: Partner[]) => { console.log('Contacts$ component', Contacts)})*/
	}
}
