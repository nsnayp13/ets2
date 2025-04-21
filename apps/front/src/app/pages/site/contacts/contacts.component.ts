// __fileName__.component.ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactsFacade } from './services/contacts.facade';
import { CommonModule } from '@angular/common';
import { ContactsComp2Component } from '@app/components/customs/contacts-comp2/contacts-comp2.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsComp2Component],
	templateUrl: './contacts.component.html',
	styleUrls: ['./contacts.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComponent {
	data$ = this.facade.contactsDataEntities$;

	readonly partners$ = this.partnerFacade.getPartners$(); //graphql

	constructor(
		private facade: ContactsFacade,
		private partnerFacade: ContactsFacade,
	) {}

	ngOnInit() {
		this.facade.getContactsData();
		this.partnerFacade.loadPartners();
	}
}
