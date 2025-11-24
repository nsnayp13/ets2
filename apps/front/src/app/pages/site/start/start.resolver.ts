import { Injectable, inject } from '@angular/core';
import { Resolve } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ContactsStore } from '../contacts/services/contacts.signal-store';
import { UsersGraphqlService } from '../../../shared/graphql/users/users.graphql';
import { ContactsUseCase } from '../contacts/services/contacts.use-case';

/**
 * Resolver для предзагрузки данных контактов на главной странице
 * Обеспечивает загрузку данных на SSR до рендеринга компонента
 */
@Injectable({ providedIn: 'root' })
export class StartResolver implements Resolve<void> {
	private contactsStore = inject(ContactsStore);
	private usersGraphqlService = inject(UsersGraphqlService);
	private contactsUseCase = inject(ContactsUseCase);

	async resolve(): Promise<void> {
		// Загружаем данные контактов и ждем их завершения
		// Это гарантирует, что данные будут загружены на SSR
		const loadUsersPromise = firstValueFrom(this.usersGraphqlService.getUsers())
			.then(result => {
				// Обновляем store с загруженными данными через метод store
				this.contactsStore.setUsers(result.data?.users ?? []);
			})
			.catch(() => {
				// Игнорируем ошибки, чтобы не блокировать рендеринг
				this.contactsStore.setUsers([]);
			});

		const loadPartnersPromise = firstValueFrom(this.contactsUseCase.execute())
			.then(departments => {
				// Обновляем store с загруженными данными через метод store
				this.contactsStore.setDepartments(departments);
			})
			.catch(() => {
				this.contactsStore.setDepartments([]);
			});

		// Ждем завершения обеих загрузок
		await Promise.all([loadUsersPromise, loadPartnersPromise]);
	}
}
