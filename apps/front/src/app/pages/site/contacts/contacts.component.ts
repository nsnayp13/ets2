// __fileName__.component.ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactsFacade } from './services/contacts.facade';
import { CommonModule } from '@angular/common';
import { ContactsTabsComponent } from '@app/shared/modules/contacts-tabs/contacts-tabs.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsTabsComponent],
	templateUrl: './contacts.component.html',
	styleUrls: ['./contacts.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComponent {
	data$ = this.facade.contactsDataEntities$;

	constructor(private facade: ContactsFacade) {}

	ngOnInit() {
		this.facade.getContactsData();
		console.log('из компонента getAll', this.facade.getContactsData());

		console.log('nameEndpoint: department');
	}
}
