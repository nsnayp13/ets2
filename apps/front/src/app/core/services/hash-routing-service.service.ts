import { inject, Injectable } from '@angular/core';
import { filter } from 'rxjs';
import { NavigationEnd, Router } from '@angular/router';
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
	/** Сохраняем sid между навигациями */
	private preservedSid: string | null = null;
	private router = inject(Router);

	/**
	 * Очищает сохраненный sid (используется при входе "под собой")
	 */
	clearPreservedSid(): void {
		this.preservedSid = null;
	}

	constructor() {
		// Сохраняем sid перед навигацией
		this.router.events
			.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
			.subscribe(() => {
				if (typeof window !== 'undefined') {
					const currentUrl = this.router.url;
					const isAdminRoute = currentUrl.startsWith('/admin');

					// Если перешли на /admin роут - удаляем sid из URL и очищаем сохраненный sid
					if (isAdminRoute) {
						const currentHash = window.location.hash;
						if (currentHash.includes('sid=')) {
							const newHash = currentHash
								.replace(/sid=[^&]+&?/, '')
								.replace(/^#&/, '#')
								.replace(/^#$/, '');
							window.location.hash = newHash;
						}
						this.preservedSid = null;
						return;
					}

					// Получаем текущий sid из hash после навигации
					const currentHash = window.location.hash;
					const sidMatch = currentHash.match(/sid=([^&]+)/);
					const currentSid = sidMatch?.[1] ?? null;

					// Если sid есть - сохраняем его для следующей навигации
					if (currentSid) {
						this.preservedSid = currentSid;
					}
					// Если sid был сохранен, но его нет в текущем URL - восстанавливаем
					// НЕ восстанавливаем sid для /admin роутов
					else if (this.preservedSid && !currentSid && !isAdminRoute) {
						// Восстанавливаем sid в hash
						const separator = currentHash ? '&' : '#';
						const newUrl = `${currentUrl}${separator}sid=${this.preservedSid}`;
						this.router.navigateByUrl(newUrl, { replaceUrl: true });
					}
				}
			});
	}
}
