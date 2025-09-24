import { inject, Injectable } from '@angular/core';
import { filter } from 'rxjs';
import { NavigationStart, Router } from '@angular/router';
import { SessionService } from './session.service';
import { LocalStorageService } from './local-storage.service';
import { Client } from '../../shared/interfaces/client-localstorage';

@Injectable({ providedIn: 'root' })
export class HashRoutingService {
	/** Сервис работы с сессиями (поиск sid по userId, загрузка из hash). */
	session = inject(SessionService);
	/** Обёртка над window.localStorage для чтения client/logged_in_as. */
	localStorage = inject(LocalStorageService);
	/** Кеш клиента из localStorage (для определения logged_in_as). */
	clientStorage: Client | undefined;

	constructor(private router: Router) {
		// На каждое начало навигации проверяем, нужно ли проставить sid в hash
		this.router.events
			.pipe(filter((e): e is NavigationStart => e instanceof NavigationStart))
			.subscribe(event => {
				if (typeof window !== 'undefined') {
					const url = new URL(event.url, window.location.origin);

					// Альтернатива: брать sid из query (?sid=...), если решим поддерживать
					// const sid = url.searchParams.get('sid');

					this.clientStorage = this.localStorage.getItem('client') ?? undefined;

					if (this.clientStorage?.logged_in_as?.id) {
						const loggedAsId = this.clientStorage.logged_in_as.id ?? '';

						if (loggedAsId) {
							// Если уже загружена сессия для другого пользователя (например, primary),
							// не подменяем URL и не переключаемся на гостевую.
							const currentSessionUserId = this.session.getSession()?.user?.id;
							if (
								currentSessionUserId &&
								String(currentSessionUserId) !== String(loggedAsId)
							) {
								return;
							}
							const sid = this.session.findSidByUserId(String(loggedAsId));

							// Если у нас есть sid для гостевой/переключённой сессии,
							// но в текущем URL отсутствует hash — проставим #sid=
							if (sid && !url.hash) {
								const newUrl = `${event.url}#sid=${sid}`;
								this.router.navigateByUrl(newUrl, { replaceUrl: true });
							}
						}
					}
				}
			});
	}
}
