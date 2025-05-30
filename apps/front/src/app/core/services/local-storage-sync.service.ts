import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';

@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	public localStorage = inject(LocalStorageService);

	// private themeClient: string = JSON.parse(localStorage.getItem('client') || '{}').theme || null;
	// private userRoleClient: RoleFront =
	// 	JSON.parse(localStorage.getItem('client') || '{}').role || null;

	// Signals для состояния
	theme = signal<string | null>(localStorage.getItem('theme'));
	userRole = signal<string | null>(localStorage.getItem('userRole'));

	constructor() {
		this.initSync();
	}

	private initSync() {
		// Слушаем события изменения localStorage в других вкладках
		window.addEventListener('storage', event => {
			if (!event.key) return;

			if (event.key === 'theme') {
				this.theme.set(event.newValue);
			}

			if (event.key === 'userRole') {
				this.userRole.set(event.newValue);
			}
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

	setTheme(theme: string) {
		console.log('setTheme', theme);
		localStorage.setItem('theme', theme);

		switch (theme) {
			case 'purple':
				document.body.classList.add('purple');
				console.log('switch setTheme purple', theme);
				break;
			case 'light':
				document.body.classList.add('light');
				break;
			case 'dark':
				document.body.classList.add('dark');
				break;
		}
	}

	setUserRole(role: string) {
		localStorage.setItem('userRole', role);
	}
}
