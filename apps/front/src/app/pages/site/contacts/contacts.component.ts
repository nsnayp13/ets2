import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactsUseCase } from './services/contacts.use-case';
import { CommonModule } from '@angular/common';
import { ContactsStore } from './services/contacts.signal-store';
import { ContactsTabsComponent } from '../../../shared/modules/contacts-tabs/contacts-tabs.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsTabsComponent],
	providers: [ContactsUseCase],
	templateUrl: './contacts.component.html',
	styleUrls: ['./contacts.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComponent {
	store = inject(ContactsStore);

	users = this.store.users;
	partnersWithUsers = this.store.partnersWithUsers;
}
