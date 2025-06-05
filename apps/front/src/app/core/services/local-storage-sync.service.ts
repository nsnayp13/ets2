import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';

@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	public localStorage = inject(LocalStorageService);

	private clientStorage = JSON.parse(localStorage.getItem('client') ?? '{}');

	// private themeClient: string = JSON.parse(localStorage.getItem('client') || '{}').theme || null;
	// private userRoleClient: RoleFront =
	// 	JSON.parse(localStorage.getItem('client') || '{}').role || null;

	// TODO Взять Тему и Роль из общего объекта

	// Signals для состояния
	theme = signal<string | null>(localStorage.getItem('theme'));
	userRole = signal<string | null>(localStorage.getItem('userRole'));

	// Добавить email
	// userEmail = signal<string>(this.clientStorage.logged_in_as.email ?? 'empty');
	userEmail = signal<string>('empty');
	client = signal<any | null>(localStorage.getItem('client'));

	public i: any = 1;

	constructor() {
		this.initSync();
	}

	private initSync() {
		// Слушаем события изменения localStorage в других вкладках
		window.addEventListener('storage', event => {
			if (!event.key) return;

			if (event.key === 'theme') {
				console.log('Устанавливаем тему', event.newValue);

				this.theme.set(event.newValue);
				if (event.newValue) {
					this.setTheme(event.newValue);
				}
			}

			if (this.clientStorage.logged_in_as) {
				// Сделать обработку коллизий
				// this.userEmail.set(String(this.clientStorage.logged_in_as.email));
			}

			if (event.key === 'userRole') {
				this.userRole.set(event.newValue);
			}

			// window.location.reload();
		});

		// Переопределяем localStorage.setItem для этой вкладки
		const originalSetItem = localStorage.setItem;

		localStorage.setItem = (key, value) => {
			const oldValue = localStorage.getItem(key);
			originalSetItem.apply(localStorage, [key, value]);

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
		localStorage.setItem('theme', theme);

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
		localStorage.removeItem('theme');
		const currentTheme = this.theme();

		if (currentTheme) {
			document.body.classList.remove(String(currentTheme));
		}

		this.theme.set(null); // Обновляем локально состояние темы
	}

	setUserRole(role: string) {
		localStorage.setItem('userRole', role);
	}
}
