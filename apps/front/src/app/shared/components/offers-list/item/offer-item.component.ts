import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	Input,
	OnInit,
	signal,
} from '@angular/core';
import { NgIf } from '@angular/common';
import { OfferCalculated } from '@common/back-gql/graphql';
import { CurrencyFormatDirective } from '../../../directives/currency-format.directive';
import { TagComponent } from '@ui/components/tag/tag.component';
import { OffersFacade } from '../../../facades/offers.facade';
import { LoggerService } from '../../../../core/services/logger.service';
import { BasketFacade } from '../../../facades/basket.facade';
import { AddBasketComponent } from '../../add-basket/add-basket.component';
import { TypeDeliveryComponent } from '../../type-delivery/type-delivery.component';

@Component({
	selector: 'ets-offer-item',
	imports: [
		NgIf,
		CurrencyFormatDirective,
		TagComponent,
		AddBasketComponent,
		TypeDeliveryComponent,
	],
	templateUrl: './offer-item.component.html',
	styleUrl: './offer-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferItemComponent implements OnInit {
	/** Товар для отображения */
	@Input() offer!: OfferCalculated;

	/** Является ли товар первым в списке */
	@Input() isFirst = true;

	/** Режим отображения списком */
	@Input() isListMode = false;

	/** Управление стратегией add-basket для этого оффера */
	@Input() addBasketControl: 'toggle' | 'remove' = 'toggle';

	/** Показывать ли кнопку добавления в корзину */
	@Input() showAddToCartButton = true;

	public isLoading = true;

	/** Включить ли функциональность изменения состояния после добавления (работает только на странице offers) */
	// @Input() enableAddedState = false;

	// Локальное состояние для input количества (только для cart страницы)
	private readonly localQuantity = signal<number>(1);

	private updateTimeout: ReturnType<typeof setTimeout> | null = null;

	// Сигнал для выбора типа доставки (true - авиа, false - обычная)
	public readonly deliveryType = signal<'avia' | 'truck'>('truck');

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
			return this.offer?.delivery?.aviaSrok;
		}
		return this.offer?.delivery?.srok ?? 0;
	});

	// Вычисляем иконку для текущего типа доставки на основе basketItem.avia
	currentDeliveryIcon = computed(() => {
		// Если товар в корзине, используем basketItem.avia
		if (this.isAddedToCart()) {
			return this.offer?.basketItem?.avia ? 'fa-plane' : 'fa-truck';
		}
		// Иначе используем текущий deliveryType
		return this.deliveryType() === 'avia' ? 'fa-plane' : 'fa-truck';
	});

	// Проверяем, добавлен ли товар в корзину
	public readonly addedLocal = signal<boolean | null>(null);

	isAddedToCart = computed(() => {
		// Источники истинности:
		// 1) Прилетевший basketItem у оффера (после рефетча или обновления стора)
		// 2) Локальный флаг до прихода обновлённых данных
		// 3) Фасад (если отслеживает добавление через стор)
		const override = this.addedLocal();
		if (override !== null) {
			return override;
		}

		const hasBasketItem = !!this.offer?.basketItem?.id;
		return hasBasketItem || this.offersFacade.isAddedToCart(this.offer);
	});

	// Количество добавленных товаров
	addedQuantity = computed(() => {
		// Отслеживаем изменения только для конкретного offer
		// Проверяем только состояние для конкретного offer
		return this.offersFacade.getAddedQuantity(this.offer);
	});

	// Локальный basketItem для UI
	basketItem = computed(() => {
		// Отслеживаем изменения только для конкретного offer
		// Проверяем только состояние для конкретного offer
		return this.offersFacade.getBasketItem(this.offer);
	});

	// Значение для input (для cart страницы используем локальное состояние)
	inputQuantity = computed(() => {
		if (this.addBasketControl === 'remove') {
			return this.localQuantity();
		}

		return this.offer?.basketItem?.quantity || 1;
	});

	constructor(
		private offersFacade: OffersFacade,
		private basketFacade: BasketFacade,
		private logger: LoggerService,
	) {
		// Простой эффект для инициализации
		effect(() => {
			const offerId = this.offer?.id;
			if (offerId) {
				// Инициализируем локальное количество для режима remove
				if (this.addBasketControl === 'remove' && this.offer?.basketItem?.quantity) {
					this.localQuantity.set(this.offer?.basketItem?.quantity);
				}

				// Не синхронизируем addedLocal из basketItem, чтобы локальные клики имели приоритет

				// Устанавливаем тип доставки на основе basketItem.avia
				const types: Array<'avia' | 'truck'> = [];
				if (this.offer?.delivery?.srok != null && this.offer?.delivery?.srok > 0) {
					types.push('truck');
				}
				if (this.offer?.delivery?.aviaSrok != null && this.offer?.delivery?.aviaSrok > 0) {
					types.push('avia');
				}

				if (types.length === 0) {
					this.deliveryType.set('truck');
					return;
				}

				// Приоритет 1: Если товар в корзине, используем basketItem.avia
				// НЕ используем this.isAddedToCart() здесь, чтобы избежать циклических зависимостей
				if (this.offer?.basketItem?.id) {
					const savedType = this.offer?.basketItem?.avia ? 'avia' : 'truck';
					if (types.includes(savedType)) {
						this.deliveryType.set(savedType);
						return;
					}
				}

				// Приоритет 2: По умолчанию выбираем обычную доставку, если доступна
				if (types.includes('truck')) {
					this.deliveryType.set('truck');
				} else if (types.includes('avia')) {
					this.deliveryType.set('avia');
				}
			}
		});

		effect(() => {
			this.basketFacade.basketUpdated();

			// const updated = this.basketFacade.basketUpdated();
			//
			// if (updated > 0) {
			// 	// this.loadOffers(); // или refetch корзины
			// }
		});
	}

	/**
	 * Обработчик события toggled из ets-add-basket в режиме external
	 */
	public onAddBasketToggled(event: { isAdded: boolean; quantity: number }): void {
		if (!this.offer?.id) return;
		// Сначала обновляем локальный UI, затем вызываем стор
		this.addedLocal.set(event.isAdded);
		if (event.isAdded) {
			const avia = this.deliveryType() === 'avia';
			this.offersFacade.addItemToBasket(this.offer, event.quantity, avia);
		} else {
			this.removeItemFromBasket();
		}
	}

	/**
	 * Инициализация локального состояния при первом рендере
	 */
	ngOnInit() {
		if (this.offer?.id) {
			// Проверяем и синхронизируем состояние, если необходимо
			this.offersFacade.checkAndSyncOffer(this.offer);
		}
	}

	// /**
	//  * Переключение типа доставки
	//  */
	// public toggleDeliveryType(): void {
	// 	// Проверяем доступные типы доставки
	// 	const types: Array<'avia' | 'truck'> = [];
	// 	if (this.offer?.delivery?.srok != null && this.offer?.delivery?.srok > 0) {
	// 		types.push('truck');
	// 	}
	// 	if (this.offer?.delivery?.aviaSrok != null && this.offer?.delivery?.aviaSrok > 0) {
	// 		types.push('avia');
	// 	}

	// 	if (types.length <= 1) {
	// 		return; // Нет смысла переключать, если доступен только один тип
	// 	}

	// 	// Если товар в корзине, переключаем на основе basketItem.avia
	// 	if (this.isAddedToCart()) {
	// 		const currentAvia = this.offer?.basketItem?.avia || false;
	// 		const newAvia = !currentAvia; // Инвертируем значение
	// 		this.updateDeliveryTypeInBasket(newAvia);
	// 	} else {
	// 		// Если товар не в корзине, переключаем локальный deliveryType
	// 		const currentType = this.deliveryType();
	// 		const currentIndex = types.indexOf(currentType);
	// 		const nextIndex = (currentIndex + 1) % types.length;
	// 		const newType = types[nextIndex];
	// 		this.deliveryType.set(newType);
	// 	}
	// }

	/**
	 * Обновление типа доставки в корзине через UPDATE_ITEM
	 */
	private updateDeliveryTypeInBasket(avia: boolean): void {
		this.offersFacade.updateDeliveryType(this.offer, avia);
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
		if (this.addBasketControl === 'remove') {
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

	// Разобраться c hitId передать нормальный если нужен сейчас вроде 0
	public addItemToActiveBasket(offerId: number, hitId: number, price: number, qty: number): void {
		// Если включена функциональность и товар уже добавлен - удаляем его
		if (this.isAddedToCart()) {
			this.logger.info('Удаляем товар из корзины при повторном клике');
			this.removeItemFromBasket();
			this.addedLocal.set(false); // 👈 переключаем локально
			return;
		}

		// Определяем тип доставки для добавления
		const avia = this.deliveryType() === 'avia';
		const quantity = Number(qty) || 1;

		// Сбрасываем локальное количество при добавлении
		this.localQuantity.set(1);

		// Используем OffersFacade для добавления товара (он сам обновит локальное состояние)
		this.offersFacade.addItemToBasket(this.offer, quantity, avia);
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
		this.offersFacade.updateItemQuantity(this.offer, newQuantity);
	}

	/**
	 * Обработчик изменения количества в input на странице корзины
	 */
	public onCartQuantityChange(event: Event): void {
		if (this.addBasketControl !== 'remove') return;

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
		if (this.addBasketControl !== 'remove') return;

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
		// Сбрасываем локальное состояние
		this.deliveryType.set('truck');
		this.localQuantity.set(1);

		// Локальный сигнал всегда имеет приоритет
		this.addedLocal.set(false);

		// Вызываем фасад асинхронно (обновление backend/stores)
		this.offersFacade.removeItemFromBasket(this.offer);
	}

	// handleAddToCart(isAdded: boolean) {}
}
