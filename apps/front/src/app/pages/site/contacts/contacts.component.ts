import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ContactsFacade } from './services/contacts.facade';
import { ContactsUseCase } from './services/contacts.use-case';
import { CommonModule } from '@angular/common';
import { ContactsStore } from './services/contacts.signal-store';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule],
	providers: [ContactsFacade, ContactsUseCase],
	templateUrl: './contacts.component.html',
	styleUrls: ['./contacts.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComponent implements OnInit {
	store = inject(ContactsStore);

	users = this.store.users;
	usersWithPartners = this.store.usersWithPartners;

	ngOnInit() {
		this.store.loadAll(); // так срабатывает эффект и данные подтягиваются
	}
}
