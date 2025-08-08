import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';
import { Theme } from '../../shared/enums/theme.enum';
import { Client } from '../../shared/interfaces/client-localstorage';

// Интерфейс для данных productOffer
export interface ProductOfferData {
	productId: number;
	hitId: number;
	basketId?: number;
}

@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	public localStorage = inject(LocalStorageService);
	private currentTheme: Theme | null = null;

	userStore = this.localStorage.getItem('user') as { id: string; email: string };

	// Signals для состояния
	theme = signal<string | null>(this.localStorage.getItem('theme'));
	userRole = signal<string | null>(this.localStorage.getItem('userRole'));

	// Добавляем signal для productOffer
	productOffer = signal<ProductOfferData | null>(this.localStorage.getItem('productOffer'));

	// Реактивный сигнал для basketActiveId (id выбранной корзины)
	// Значение инициализируется из localStorage при старте
	// Этот сигнал будет автоматически обновляться при изменении localStorage (в любой вкладке)
	basketActiveId = signal<number | null>(
		this.localStorage.getItem('basketActiveId') !== null
			? Number(this.localStorage.getItem('basketActiveId'))
			: null,
	);

	// Добавить email
	userEmail = signal<string>(this.userStore?.email);

	// userEmail = signal<string>('empty');
	client = signal<Client | null>(this.localStorage.getItem('client'));

	constructor() {
		// --- Реактивная синхронизация basketActiveId с localStorage ---
		// 1. Слушаем событие storage (для других вкладок)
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

				// Добавляем обработку productOffer
				if (event.key === 'productOffer') {
					const newProductOffer = event.newValue ? JSON.parse(event.newValue) : null;
					this.productOffer.set(newProductOffer);
				}

				// Если изменился basketActiveId — обновляем сигнал
				if (event.key === 'basketActiveId') {
					this.basketActiveId.set(event.newValue ? Number(event.newValue) : null);
				}
			});
		}
		// 2. Переопределяем setItem для текущей вкладки,
		// чтобы сигнал basketActiveId обновлялся мгновенно
		const originalSetItem = this.localStorage.setItem;
		this.localStorage.setItem = (key, value) => {
			originalSetItem.apply(this.localStorage, [key, value]);

			if (key === 'theme') {
				const newTheme = value as Theme;
				// Проверяем, что тема действительно изменилась
				if (newTheme && newTheme !== this.currentTheme) {
					this.currentTheme = newTheme;
					this.theme.set(newTheme);
				}
			}

			// Добавляем обработку productOffer для текущей вкладки
			if (key === 'productOffer') {
				this.productOffer.set(value as ProductOfferData);
			}

			// Если изменился basketActiveId — обновляем сигнал
			if (key === 'basketActiveId') {
				this.basketActiveId.set(value ? Number(value) : null);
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
		if (this.currentTheme === theme) {
			return;
		}

		// Сначала удаляем старый класс темы, если он был
		if (this.currentTheme) {
			document.body.classList.remove(this.currentTheme);
		}

		// Добавляем новый класс в зависимости от темы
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

		// Сохраняем в localStorage. Благодаря обертке в initSync()
		// это также обновит this.currentTheme и сигнал this.theme
		this.localStorage.setItem('theme', theme);
	}

	removeTheme() {
		const themeToRemove = this.theme();
		if (themeToRemove) {
			document.body.classList.remove(String(themeToRemove));
		}

		this.localStorage.removeItem('theme');
		this.theme.set(null);
		this.currentTheme = null; // Сбрасываем и приватное свойство
	}

	setUserRole(role: string) {
		this.localStorage.setItem('userRole', role);
	}

	syncUserEmailFromStorage() {
		const user = this.localStorage.getItem('user') as { id: string; email: string } | null;
		this.userEmail.set(user?.email ?? '');
	}

	// Методы для работы с productOffer
	getProductOffer() {
		return this.productOffer;
	}

	getOfferByBasket() {
		return this.productOffer;
	}

	setProductOffer(data: ProductOfferData) {
		// Проверяем, изменились ли данные, чтобы избежать лишних обновлений
		const currentData = this.productOffer();
		if (
			currentData &&
			currentData.productId === data.productId &&
			currentData.hitId === data.hitId &&
			currentData.basketId === data.basketId
		) {
			return; // Данные не изменились, пропускаем обновление
		}

		this.localStorage.setItem('productOffer', data);
		// Принудительно обновляем сигнал для текущей вкладки
		this.productOffer.set(data);
	}

	// Методы для работы с basketActiveId
	setBasketActiveId(basketId: number | null) {
		if (basketId) {
			this.localStorage.setItem('basketActiveId', basketId.toString());
		} else {
			this.localStorage.removeItem('basketActiveId');
		}
		this.basketActiveId.set(basketId);
	}

	getBasketActiveId() {
		return this.basketActiveId;
	}
}
