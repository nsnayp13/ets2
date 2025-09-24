import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';
import { Theme } from '../../shared/enums/theme.enum';
import { Client } from '../../shared/interfaces/client-localstorage';
import { SessionService } from './session.service';

/**
 * Интерфейс для данных выбранного предложения продукта
 * (может использоваться для совместимости со старыми компонентами).
 */
export interface ProductOfferData {
	productId: number;
	hitId: number;
	basketId?: number;
}

/**
 * Сервис синхронизации состояния UI с localStorage и текущей сессией пользователя.
 *
 * Хранит реактивные сигналы для темы, роли пользователя, email и активной корзины (на вкладку).
 * Слушает событие `storage` для межвкладочной синхронизации и перехватывает
 * `localStorage.setItem` для мгновенного обновления локальных сигналов.
 */
@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	/** Обёртка над window.localStorage (типобезопасные get/set). */
	public localStorage = inject(LocalStorageService);
	/** Текущая применённая тема на уровне DOM (нужна для снятия CSS‑класса). */
	private currentTheme: Theme | null = null;
	/** Доступ к сессии для синхронизации UI‑состояния с данными пользователя. */
	private sessionService = inject(SessionService);

	/** Кеш пользователя из localStorage при старте (используется для initial email). */
	userStore = this.localStorage.getItem('user') as { id: string; email: string };

	/**
	 * Тема интерфейса. Берётся из localStorage и синхронизируется между вкладками.
	 */
	theme = signal<string | null>(this.localStorage.getItem('theme'));
	/**
	 * Роль пользователя, сохранённая в localStorage (не критично для безопасности).
	 */
	userRole = signal<string | null>(this.localStorage.getItem('userRole'));

	/**
	 * Активная корзина. Чисто локальный сигнал для вкладки/сессии,
	 * без записи в localStorage (хранится в сессии пользователя).
	 */
	basketActiveId = signal<number | null>(null);

	/**
	 * Email текущего пользователя (UI-значение). Инициализируется из localStorage.
	 */
	userEmail = signal<string>(this.userStore?.email);

	// userEmail = signal<string>('empty');
	/**
	 * Объект клиента (кеш UI) из localStorage, если есть.
	 */
	client = signal<Client | null>(this.localStorage.getItem('client'));

	constructor() {
		// --- Реактивная синхронизация с localStorage ---
		if (typeof window !== 'undefined') {
			window.addEventListener('storage', event => {
				if (!event.key) return;

				if (event.key === 'theme') {
					const newTheme = event.newValue as Theme;
					if (newTheme && newTheme !== this.currentTheme) {
						this.currentTheme = newTheme;
						this.theme.set(newTheme);
						// Применяем тему к DOM и отражаем её в localStorage
						this.setTheme(newTheme);
					}
				}
			});
		}

		// Переопределяем setItem для текущей вкладки, чтобы мгновенно обновлять сигналы
		const originalSetItem = this.localStorage.setItem;
		this.localStorage.setItem = (key, value) => {
			originalSetItem.apply(this.localStorage, [key, value]);

			if (key === 'theme') {
				const newTheme = value as Theme;
				if (newTheme && newTheme !== this.currentTheme) {
					this.currentTheme = newTheme;
					this.theme.set(newTheme);
				}
			}

			// При смене пользователя можно обнулять локальный basketActiveId
		};
	}

	/** Возвращает сигнал клиента (UI-кеш из localStorage). */
	getClient() {
		return this.client;
	}

	/** Возвращает сигнал email текущего пользователя. */
	getUserEmail() {
		return this.userEmail;
	}

	/** Обновляет email в локальном сигнале (без записи в localStorage). */
	updateUserEmail(email: string) {
		this.userEmail.set(email);
	}

	/** Возвращает сигнал темы интерфейса. */
	getThemeSignal() {
		return this.theme;
	}

	/**
	 * Устанавливает тему интерфейса: снимает предыдущий CSS-класс и добавляет новый.
	 * Сохраняет значение в localStorage и синхронизирует между вкладками.
	 */
	setTheme(theme: Theme) {
		if (this.currentTheme === theme) {
			return;
		}

		if (this.currentTheme) {
			document.body.classList.remove(this.currentTheme);
		}

		switch (theme) {
			case Theme.purple:
				document.body.classList.add('purple');
				break;
			case Theme.light:
				document.body.classList.add('light');
				break;
			default:
				document.body.classList.add('base');
				break;
		}

		this.localStorage.setItem('theme', theme);
	}

	/** Сбрасывает тему: удаляет CSS-класс, очищает localStorage и локальные сигналы. */
	removeTheme() {
		const themeToRemove = this.theme();
		if (themeToRemove) {
			document.body.classList.remove(String(themeToRemove));
		}

		this.localStorage.removeItem('theme');
		this.theme.set(null);
		this.currentTheme = null; // Сбрасываем и приватное свойство
	}

	/** Сохраняет роль пользователя в localStorage (используется UI). */
	setUserRole(role: string) {
		this.localStorage.setItem('userRole', role);
	}

	/** Перечитывает email пользователя из localStorage и обновляет сигнал. */
	syncUserEmailFromStorage() {
		const user = this.localStorage.getItem('user') as { id: string; email: string } | null;
		this.userEmail.set(user?.email ?? '');
	}

	/**
	 * Устанавливает активную корзину для текущей вкладки и синхронизирует её в сессии пользователя.
	 * При `null` — очищает basketActiveId в сессии.
	 */
	setBasketActiveId(basketId: number | null) {
		this.basketActiveId.set(basketId);
		if (basketId !== null) {
			this.sessionService.updateCurrentUserBasketActiveId(basketId);
		} else {
			this.sessionService.updateDataCurrentSession({ basketActiveId: undefined });
		}
	}

	/** Возвращает сигнал текущего basketActiveId. */
	getBasketActiveId() {
		return this.basketActiveId;
	}
}
