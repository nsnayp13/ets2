import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactsUseCase } from './services/contacts.use-case';
import { CommonModule } from '@angular/common';
import { ContactsStore } from './services/contacts.signal-store';
import { ContactsTabsComponent } from '../../../shared/modules/contacts-tabs/contacts-tabs.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsTabsComponent, HeadlineComponent],
	providers: [ContactsUseCase],
	templateUrl: './contacts.component.html',
	styleUrls: ['./contacts.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComponent {
	store = inject(ContactsStore);

	// logEffect = effect(() => {
	// 	const u = this.users();
	// 	const pwu = this.partnersWithUsers();
	// 	console.log('[ContactsComponent] users changed:', u);
	// 	console.log('[ContactsComponent] partnersWithUsers changed:', pwu);
	// });

	users = this.store.users;
	partnersWithUsers = this.store.partnersWithUsers;
}
