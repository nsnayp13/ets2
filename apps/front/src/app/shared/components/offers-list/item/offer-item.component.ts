import {
	ChangeDetectionStrategy,
	Component,
	Input,
	computed,
	effect,
	inject,
	signal,
} from '@angular/core';
import { NgIf } from '@angular/common';
import { OfferCalculated } from '@common/back-gql/graphql';
import { CurrencyFormatDirective } from '../../../directives/currency-format.directive';
import { TagComponent } from '@ui/components/tag/tag.component';
import { BasketFacade } from '../../../facades/basket.facade';
import { LocalStorageSyncService } from '../../../../core/services/local-storage-sync.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { BasketSignalStore } from '../../../signal-store/basket.signal-store';

@Component({
	selector: 'ets-offer-item',
	imports: [NgIf, CurrencyFormatDirective, TagComponent],
	templateUrl: './offer-item.component.html',
	styleUrl: './offer-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferItemComponent {
	/** Товар для отображения */
	@Input() offer!: OfferCalculated;

	/** Является ли товар первым в списке */
	@Input() isFirst = true;

	/** Режим отображения списком */
	@Input() isListMode = false;

	/** Отображается ли на странице корзины */
	@Input() isCartPage = false;

	/** Показывать ли кнопку добавления в корзину */
	@Input() showAddToCartButton = true;

	/** Включить ли функциональность изменения состояния после добавления (работает только на странице offers) */
	@Input() enableAddedState = false;

	private readonly basketSignalStore = inject(BasketSignalStore);

	// Локальное состояние для input количества (только для cart страницы)
	private readonly localQuantity = signal<number>(1);
	private updateTimeout: ReturnType<typeof setTimeout> | null = null;

	// Сигнал для выбора типа доставки (true - авиа, false - обычная)
	public readonly deliveryType = signal<'avia' | 'regular'>('regular');

	// Вычисляем доступные типы доставки
	availableDeliveryTypes = computed(() => {
		const types: Array<'avia' | 'regular'> = [];

		// Проверяем обычную доставку (не null и больше 0)
		if (this.offer?.delivery?.srok != null && this.offer.delivery.srok > 0) {
			types.push('regular');
		}

		// Проверяем авиадоставку (не null и больше 0)
		if (this.offer?.delivery?.aviaSrok != null && this.offer.delivery.aviaSrok > 0) {
			types.push('avia');
		}

		return types;
	});

	// Проверка на товар в наличии
	isInStock = computed(() => {
		const aviaSrok = this.offer?.delivery?.aviaSrok;
		const srok = this.offer?.delivery?.srok;

		return (aviaSrok === null || aviaSrok === 0) && srok === 0;
	});

	// Вычисляем текущий срок доставки
	currentDeliverySrok = computed(() => {
		const type = this.deliveryType();
		if (type === 'avia' && this.offer?.delivery?.aviaSrok != null) {
			return this.offer.delivery.aviaSrok;
		}
		return this.offer?.delivery?.srok ?? 0;
	});

	// Вычисляем иконку для текущего типа доставки
	currentDeliveryIcon = computed(() => {
		return this.deliveryType() === 'avia' ? 'fa-plane' : 'fa-truck';
	});

	// Реактивный computed сигнал для состояния добавления
	isAddedToCart = computed(() => {
		if (!this.enableAddedState || !this.offer?.id) return false;
		const addedItems = this.localStorageSyncService.addedItems();
		const offerId = Number(this.offer.id);
		return addedItems.some(item => item.offerId === offerId);
	});

	// Количество добавленных товаров
	addedQuantity = computed(() => {
		if (!this.enableAddedState || !this.offer?.id) return 0;
		const qty = this.localStorageSyncService.getItemQty(Number(this.offer.id));
		return qty;
	});

	// Значение для input (для cart страницы используем локальное состояние)
	inputQuantity = computed(() => {
		if (this.isCartPage) {
			return this.localQuantity();
		}
		return this.offer?.basketItem?.quantity || 1;
	});

	constructor(
		private basketFacade: BasketFacade,
		private localStorageSyncService: LocalStorageSyncService,
		private logger: LoggerService,
	) {
		// Effect для принудительного обновления при изменении offer
		effect(() => {
			if (this.enableAddedState && this.offer?.id) {
				// Принудительно вызываем computed для обновления
				this.isAddedToCart();
			}
		});

		// Effect для инициализации локального количества при изменении offer
		effect(() => {
			if (this.isCartPage && this.offer?.basketItem?.quantity) {
				this.localQuantity.set(this.offer.basketItem.quantity);
			}
		});

		// Effect для установки типа доставки по умолчанию или из корзины
		effect(() => {
			const availableTypes = this.availableDeliveryTypes();
			if (availableTypes.length > 0) {
				// Если товар в корзине, используем сохраненный тип доставки
				if (this.offer?.basketItem) {
					const savedType = this.offer.basketItem.avia ? 'avia' : 'regular';
					if (availableTypes.includes(savedType)) {
						this.deliveryType.set(savedType);
						return;
					}
				}

				// По умолчанию выбираем обычную доставку, если доступна
				if (availableTypes.includes('regular')) {
					this.deliveryType.set('regular');
				} else if (availableTypes.includes('avia')) {
					this.deliveryType.set('avia');
				}
			}
		});
	}

	/**
	 * Переключение типа доставки
	 */
	public toggleDeliveryType(): void {
		const availableTypes = this.availableDeliveryTypes();
		const currentType = this.deliveryType();

		if (availableTypes.length <= 1) return;

		// Переключаем между доступными типами
		const currentIndex = availableTypes.indexOf(currentType);
		const nextIndex = (currentIndex + 1) % availableTypes.length;
		const newType = availableTypes[nextIndex];
		this.deliveryType.set(newType);

		// Если товар в корзине, обновляем тип доставки
		if (this.offer?.basketItem) {
			this.updateDeliveryTypeInBasket(newType === 'avia');
		}
	}

	/**
	 * Обновление типа доставки в корзине
	 */
	private updateDeliveryTypeInBasket(avia: boolean): void {
		// Проверяем, что товар в корзине
		if (!this.offer?.basketItem?.id) {
			this.logger.warn('Товар не найден в корзине');
			return;
		}

		this.basketFacade
			.updateItem({
				itemId: Number(this.offer.basketItem.id),
				price: this.offer.basketItem.price || 0,
				qty: this.offer.basketItem.quantity,
				avia,
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Тип доставки обновлен в корзине:', avia);
					}
				},
				error: error => {
					this.logger.error('Ошибка обновления типа доставки:', error);
				},
			});
	}

	/**
	 * Безопасная проверка на null/undefined
	 */
	private isNotNullOrZero(value: number | null | undefined): boolean {
		return value != null && value > 0;
	}

	/**
	 * Безопасное получение значения с fallback
	 */
	private getValueOrDefault(value: number | null | undefined, defaultValue = 0): number {
		return value ?? defaultValue;
	}

	/** Возвращает логотип бренда */
	public getBrandLogo(brand: string): string {
		const brandLogos: Record<string, string> = {
			ZF: 'logo-zf.svg',
			SACHS: 'logo-sachs.svg',
			LEMFORDER: 'logo-lemforder.svg',
			BOSCH: 'logo-bosch.svg',
			CONTINENTAL: 'logo-continental.svg',
		};
		return brandLogos[brand?.toUpperCase()] || 'mock.svg';
	}

	/** Парсит вес из строки в число */
	public parseWeight(weight: string | number | null | undefined): number {
		if (typeof weight === 'number') return weight;
		if (typeof weight === 'string') {
			const parsed = parseFloat(weight.replace(',', '.'));
			return isNaN(parsed) ? 0 : parsed;
		}
		return 0;
	}

	/**
	 * Безопасное приведение строки к числу с валидацией
	 */
	public getQuantity(value: string): number {
		if (this.isCartPage) {
			// Для cart страницы используем локальное состояние
			const num = Number(value);
			return isNaN(num) || num < 1 ? this.localQuantity() : num;
		}

		// Для offers страницы используем старую логику
		const previousValue = this.offer?.basketItem?.quantity || 1;
		return this.validateQuantity(value, previousValue);
	}

	/**
	 * Добавление товара в активную корзину
	 */
	public addItemToActiveBasket(offerId: number, hitId: number, price: number, qty: number): void {
		// Если включена функциональность и товар уже добавлен - удаляем его
		if (this.enableAddedState && this.isAddedToCart()) {
			this.logger.info('Удаляем товар из корзины при повторном клике');
			this.removeItemFromBasket();
			return;
		}

		const activeBasketId = this.localStorageSyncService.basketActiveId();

		if (!activeBasketId) {
			this.logger.warn('Нет активной корзины');
			return;
		}

		// Определяем тип доставки для добавления
		const avia = this.deliveryType() === 'avia';

		this.basketFacade
			.addItemToBasket({
				basketId: activeBasketId,
				offerId: Number(offerId),
				hitId: Number(hitId),
				qty: Number(qty) || 1,
				price: Number(price),
				avia, // Добавляем тип доставки
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info(
							'Товар добавлен в активную корзину с типом доставки:',
							avia,
						);

						// Изменяем состояние только если включена функциональность
						if (this.enableAddedState) {
							this.localStorageSyncService.saveAddedItem(
								Number(offerId),
								Number(qty) || 1,
							);
						}
					}
				},
				error: error => {
					this.logger.error('Ошибка добавления товара:', error);
				},
			});
	}

	/**
	 * Валидация количества с учетом всех ограничений
	 */
	public validateQuantity(value: string, previousValue = 1): number {
		const num = Number(value);

		// Если не число или NaN - возвращаем предыдущее значение
		if (isNaN(num)) {
			return previousValue;
		}

		// Минимальное значение 1
		if (num < 1) {
			return previousValue;
		}

		// Максимальное значение rest
		const maxQty = this.offer?.rest || 1;
		if (num > maxQty) {
			return previousValue;
		}

		// Проверка кратности multyQty (если значение не равно rest и multyQty > 1)
		const multyQty = this.offer?.multyQty || 1;
		// Не учитываем кратность если количество равно rest (остатку) - позволяем заказать весь остаток
		if (multyQty > 1 && num !== maxQty && num % multyQty !== 0) {
			// Находим ближайшее кратное значение
			const nearestMultiple = Math.round(num / multyQty) * multyQty;
			const validQty = Math.max(1, Math.min(nearestMultiple, maxQty));
			return validQty;
		}

		return num;
	}

	/**
	 * Обработчик ввода (разрешает свободный ввод)
	 */
	public onQuantityInput(event: Event): void {
		const input = event.target as HTMLInputElement;
		const value = input.value;

		// Разрешаем пустую строку и только цифры
		if (value === '') {
			return; // Разрешаем пустую строку
		}

		// Проверяем, что введены только цифры
		if (!/^\d+$/.test(value)) {
			// Если введены не цифры - удаляем последний символ
			input.value = value.replace(/[^\d]/g, '');
			return;
		}

		const num = Number(value);

		// Если вводят 0 - заменяем на 1
		if (num === 0) {
			input.value = '1';
			return;
		}

		// Если вводят больше rest - заменяем на rest
		const maxQty = this.offer?.rest || 1;
		if (num > maxQty) {
			input.value = maxQty.toString();
			return;
		}
	}

	/**
	 * Обработчик изменения количества в input (только при потере фокуса)
	 */
	public onQuantityBlur(event: Event): void {
		const input = event.target as HTMLInputElement;
		const value = input.value;
		const previousValue = this.offer?.basketItem?.quantity || 1;

		// Если пустая строка - возвращаем предыдущее значение
		if (value === '' || value === null || value === undefined) {
			input.value = previousValue.toString();
			return;
		}

		const validatedValue = this.validateQuantity(value, previousValue);

		// Обновляем значение в input только если оно изменилось
		if (Number(value) !== validatedValue) {
			input.value = validatedValue.toString();
		}
	}

	/**
	 * Обновление количества товара в корзине
	 */
	public updateItemQuantity(offerId: number, newQuantity: number): void {
		// Проверяем, что товар в корзине
		if (!this.offer?.basketItem?.id) {
			this.logger.warn('Товар не найден в корзине');
			return;
		}

		// Проверяем, изменилось ли значение
		const currentQuantity = this.offer?.basketItem?.quantity || 1;
		if (newQuantity === currentQuantity) {
			this.logger.info(`Количество товара ${offerId} не изменилось: ${newQuantity}`);
			return;
		}

		this.basketFacade
			.updateItemQuantity({
				itemId: Number(this.offer.basketItem.id),
				price: this.offer.basketItem.price || 0,
				qty: newQuantity,
				avia: this.offer.basketItem.avia || false,
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info(`Количество товара ${offerId} обновлено: ${newQuantity}`);
						this.localQuantity.set(newQuantity);
					}
				},
				error: error => {
					this.logger.error('Ошибка обновления количества товара:', error);
				},
			});
	}

	/**
	 * Обработчик изменения количества в input на странице корзины
	 */
	public onCartQuantityChange(event: Event): void {
		if (!this.isCartPage) return;

		const input = event.target as HTMLInputElement;
		const value = input.value;

		// Разрешаем пустую строку для удаления
		if (value === '') {
			return;
		}

		// Проверяем, что введены только цифры
		if (!/^\d+$/.test(value)) {
			// Если введены не цифры - удаляем последний символ
			input.value = value.replace(/[^\d]/g, '');
			return;
		}

		const num = Number(value);

		// Если вводят 0 - заменяем на 1
		if (num === 0) {
			input.value = '1';
			this.localQuantity.set(1);
			return;
		}

		// Если вводят больше rest - заменяем на rest
		const maxQty = this.offer?.rest || 1;
		if (num > maxQty) {
			input.value = maxQty.toString();
			this.localQuantity.set(maxQty);
			return;
		}

		// Проверяем, изменилось ли значение
		const currentQuantity = this.offer?.basketItem?.quantity || 1;
		if (num === currentQuantity) {
			// Обновляем только локальное состояние, но не вызываем API
			this.localQuantity.set(num);
			return;
		}

		// Обновляем локальное состояние
		this.localQuantity.set(num);

		// Debounce для предотвращения частых обновлений
		if (this.updateTimeout) {
			clearTimeout(this.updateTimeout);
		}

		this.updateTimeout = setTimeout(() => {
			this.updateItemQuantity(Number(this.offer.id), num);
		}, 700);
	}

	/**
	 * Обработчик потери фокуса для cart страницы
	 */
	public onCartQuantityBlur(event: Event): void {
		if (!this.isCartPage) return;

		const input = event.target as HTMLInputElement;
		const value = input.value;

		// Если пустая строка - возвращаем предыдущее значение
		if (value === '' || value === null || value === undefined) {
			const previousValue = this.offer?.basketItem?.quantity || 1;
			input.value = previousValue.toString();
			this.localQuantity.set(previousValue);
			return; // Не вызываем API, так как значение не изменилось
		}

		const num = Number(value);

		// Если не число или меньше 1 - возвращаем предыдущее значение
		if (isNaN(num) || num < 1) {
			const previousValue = this.offer?.basketItem?.quantity || 1;
			input.value = previousValue.toString();
			this.localQuantity.set(previousValue);
			return; // Не вызываем API, так как значение не изменилось
		}

		// Максимальное значение rest
		const maxQty = this.offer?.rest || 1;
		if (num > maxQty) {
			input.value = maxQty.toString();
			this.localQuantity.set(maxQty);
			// Проверяем, изменилось ли значение перед вызовом API
			const currentQuantity = this.offer?.basketItem?.quantity || 1;
			if (maxQty !== currentQuantity) {
				this.updateItemQuantity(Number(this.offer.id), maxQty);
			}
		} else {
			// Проверяем, изменилось ли значение перед вызовом API
			const currentQuantity = this.offer?.basketItem?.quantity || 1;
			if (num !== currentQuantity) {
				this.updateItemQuantity(Number(this.offer.id), num);
			}
		}
	}

	/**
	 * Удаление товара из корзины
	 */
	public removeItemFromBasket(): void {
		const activeBasketId = this.localStorageSyncService.basketActiveId();

		if (!activeBasketId) {
			this.logger.warn('Нет активной корзины');
			return;
		}

		this.basketFacade
			.removeItemFromBasket({
				basketId: activeBasketId,
				offerId: Number(this.offer.id),
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Товар удален из корзины:', this.offer.id);
						// Сбрасываем состояние только если включена функциональность
						if (this.enableAddedState) {
							this.localStorageSyncService.removeAddedItem(Number(this.offer.id));
						}
					}
				},
				error: error => {
					this.logger.error('Ошибка удаления товара:', error);
				},
			});
	}
}
