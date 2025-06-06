import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';

@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	public localStorage = inject(LocalStorageService);

	// private clientStorage = JSON.parse(this.localStorage.getItem('client') ?? '{}');

	// private themeClient: string = JSON.parse(this.localStorage.getItem('client') || '{}').theme || null;
	// private userRoleClient: RoleFront =
	// 	JSON.parse(this.localStorage.getItem('client') || '{}').role || null;

	// Переделать
	userStore = this.localStorage.getItem('user') as { id: string; email: string };

	// TODO Взять Тему и роль из общего объекта

	// Signals для состояния
	theme = signal<string | null>(this.localStorage.getItem('theme'));
	userRole = signal<string | null>(this.localStorage.getItem('userRole'));

	// Добавить email

	userEmail = signal<any>(this.userStore.email);

	// userEmail = signal<string>('empty');
	client = signal<any | null>(this.localStorage.getItem('client'));

	public i: any = 1;

	constructor() {
		this.initSync();
	}

	private initSync() {
		// Слушаем события изменения this.localStorage в других вкладках
		if (typeof window !== 'undefined') {
			window.addEventListener('storage', event => {
				if (!event.key) return;

				if (event.key === 'theme') {
					this.theme.set(event.newValue);
					if (event.newValue) {
						this.setTheme(event.newValue);
					}
				}

				// if (this.clientStorage.logged_in_as) {
				// 	// Сделать обработку коллизий
				// 	// this.userEmail.set(String(this.clientStorage.logged_in_as.email));
				// }

				if (event.key === 'userRole') {
					this.userRole.set(event.newValue);
				}

				// window.location.reload();
			});
		}

		// Переопределяем this.localStorage.setItem для этой вкладки
		const originalSetItem = this.localStorage.setItem;

		this.localStorage.setItem = (key, value) => {
			const oldValue = this.localStorage.getItem(key);
			originalSetItem.apply(this.localStorage, [key, value]);

			if (key === 'theme') {
				this.theme.set(value);
			}

			if (key === 'userRole') {
				this.userRole.set(value);
			}
		};
	}

	getClient() {
		return this.client;
	}

	getUserEmail() {
		return this.userEmail;
	}

	updateUserEmail(email: string) {
		this.userEmail.set(email);
	}

	getThemeSignal() {
		return this.theme;
	}

	setTheme(theme: string) {
		this.localStorage.setItem('theme', theme);

		switch (theme) {
			case 'purple':
				document.body.classList.add('purple');
				this.theme.set(theme);
				break;
			case 'light':
				document.body.classList.add('light');
				break;
			default:
				document.body.classList.add('base');
				break;
		}
	}

	removeTheme() {
		this.localStorage.removeItem('theme');
		const currentTheme = this.theme();

		if (currentTheme) {
			document.body.classList.remove(String(currentTheme));
		}

		this.theme.set(null); // Обновляем локально состояние темы
	}

	setUserRole(role: string) {
		this.localStorage.setItem('userRole', role);
	}
}
