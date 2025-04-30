// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, effect, inject, OnInit } from '@angular/core';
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

	// 👇 Получаешь сигнал users (это функция!)
	users = this.store.users;

	// 👇 Computed сигнал usersWithPartners
	usersWithPartners = this.store.usersWithPartners;

	constructor() {
		// 🔥 Реактивный эффект (вызывается когда users меняется)
		effect(() => {
			console.log('Users changed:', this.users());
		});
	}

	ngOnInit() {
		console.log('Calling loadAll from ngOnInit');
		this.store.loadAll(); // так срабатывает эффект и данные подтягиваются
	}
}
