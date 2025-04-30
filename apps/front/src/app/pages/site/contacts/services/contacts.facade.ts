import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { ContactsUseCase } from './contacts.use-case';
import { Partner, User } from '../../../../../../../../apps/common/back-gql/graphql';
import { PartnerGraphqlService } from '../../../../core/graphql/users/users.graphql';

@Injectable({ providedIn: 'root' })
export class ContactsFacade {
	// Signals
	private readonly users = signal<User[]>([]);
	private readonly partners = signal<Partner[]>([]);

	readonly users$ = computed(() => this.users());
	readonly partners$ = computed(() => this.partners());

	readonly partnerGraphqlService = inject(PartnerGraphqlService);

	constructor(private getAllContacts: ContactsUseCase) {
		// Автоматически загружаем данные при создании фасада
		this.loadContacts();
		this.loadUsers();

		// Эффект для логов, будет срабатывать каждый раз, когда usersWithPartners изменится
		effect(() => {
			console.log('Users with partners', this.usersWithPartners());
		});
	}

	private loadContacts() {
		this.getAllContacts.execute().subscribe((contacts: Partner[]) => {
			console.log('Contacts', contacts);
			this.partners.set(contacts);
		});
	}

	private loadUsers() {
		this.partnerGraphqlService.getUsers().subscribe((result: any) => {
			const users = result.data?.users ?? [];
			console.log('users from apollo', users);
			this.users.set(users);
		});
	}

	readonly usersWithPartners = computed(() => {
		const partnersMap = new Map(this.partners().map(p => [String(p.id), p]));

		return this.users()
			.map(user => {
				const partner =
					user.partnerId !== undefined
						? partnersMap.get(String(user.partnerId))
						: undefined;

				return partner ? { ...user, partner } : null;
			})
			.filter((u): u is User & { partner: Partner } => u !== null);
	});
}
