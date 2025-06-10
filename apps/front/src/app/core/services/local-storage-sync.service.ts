import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';
import { Theme } from '../../shared/enums/theme.enum';

@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	public localStorage = inject(LocalStorageService);
  private currentTheme: Theme | null = null;

  userStore = this.localStorage.getItem('user') as { id: string; email: string };

	// TODO Взять Тему и роль из общего объекта

	// Signals для состояния
	theme = signal<string | null>(this.localStorage.getItem('theme'));
	userRole = signal<string | null>(this.localStorage.getItem('userRole'));

	// Добавить email
	userEmail = signal<any>(this.userStore?.email);

	// userEmail = signal<string>('empty');
	client = signal<any | null>(this.localStorage.getItem('client'));

	public i: any = 1;

	constructor() {
		this.initSync();
	}

  private initSync() {
    this.currentTheme = this.localStorage.getItem('theme') as Theme | null;

    // Слушаем события изменения localStorage в других вкладках
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', event => {
        if (!event.key) return;

        if (event.key === 'theme') {
          const newTheme = event.newValue as Theme;
          // Проверяем, что тема действительно изменилась
          if (newTheme && newTheme !== this.currentTheme) {
            this.currentTheme = newTheme;
            this.theme.set(newTheme);
            this.setTheme(newTheme);
          }
        }
      });
    }

    // Переопределяем localStorage.setItem для этой вкладки
    const originalSetItem = this.localStorage.setItem;

    this.localStorage.setItem = (key, value) => {
      const oldValue = this.localStorage.getItem(key);
      originalSetItem.apply(this.localStorage, [key, value]);

      if (key === 'theme') {
        const newTheme = value as Theme;
        // Проверяем, что тема действительно изменилась
        if (newTheme && newTheme !== this.currentTheme) {
          this.currentTheme = newTheme;
          this.theme.set(newTheme);
        }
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

  setTheme(theme: Theme) {
    // Проверяем, не пытаемся ли мы установить ту же тему
    if (this.currentTheme === theme) return;

    try {
      this.localStorage.setItem('theme', theme);

      switch (theme) {
        case Theme.purple:
          document.body.classList.add('purple');
          this.theme.set(theme);
          break;
        case Theme.light:
          document.body.classList.add('light');
          break;
        default:
          document.body.classList.add('base');
          break;
      }
    } finally {
      console.log('finally')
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
