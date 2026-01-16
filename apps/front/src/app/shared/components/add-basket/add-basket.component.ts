import {
	ChangeDetectionStrategy,
	Component,
	computed,
	EventEmitter,
	Input,
	Output,
	signal,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { OfferCalculated } from '@common/back-gql/graphql';
import { OffersFacade } from '../../facades/offers.facade';
import { AddBasketButtonComponent } from './add-basket-button/add-basket-button.component';
import { LoggerService } from '../../../core/services/logger.service';

@Component({
	selector: 'ets-add-basket',
	imports: [CommonModule, AddBasketButtonComponent],
	templateUrl: './add-basket.component.html',
	styleUrl: './add-basket.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'inline-flex items-center gap-2' },
})
export class AddBasketComponent {
	/** Текущее предложение (offer), для которого рендерится кнопка корзины */
	@Input() offer!: OfferCalculated;
	/** Количество для добавления (используется при клике или в бейдже) */
	@Input() quantity = 1;
	/** Тип доставки для добавления: true — авиа, false — обычная */
	@Input() avia = false;
	/** Отключает интерактивность (клик по кнопке игнорируется) */
	@Input() disabled = false;

	// Strategy inputs
	/**
	 * Стратегия поведения компонента:
	 * 'toggle' — переключает добавление/удаление через фасад
	 * 'remove' — всегда удаляет через фасад (если уже добавлен), иначе no-op
	 */
	@Input() control: 'toggle' | 'remove' = 'toggle';
	/** Только отображение: клики и действия отключены */
	@Input() readonly = false;
	/** Принудительная установка состояния добавленности (высший приоритет) */
	@Input() set forceIsAdded(v: boolean | null) {
		this.addedOverride.set(v);
	}
	/**
	 * Опциональный ID корзины для переопределения активной корзины при добавлении товаров.
	 * Если не указан, используется активная корзина из session/localStorage.
	 * Передается из OfferItemComponent для специальных случаев (например, компонент проценки).
	 */
	@Input() basketId?: number | null;

	/**
	 * Опциональный hitId для использования при добавлении товаров в корзину.
	 * Если не указан, используется значение по умолчанию (0).
	 * Передается из OfferItemComponent для корректной работы с корзиной.
	 */
	@Input() hitId?: number | null;

	/** Событие для стратегии 'external': сообщает новое состояние и количество */
	@Output() toggled = new EventEmitter<{ isAdded: boolean; quantity: number }>();

	private readonly offers = inject(OffersFacade);
	private readonly logger = inject(LoggerService);

	private addedOverride = signal<boolean | null>(null);
	private quantityOverride = signal<number | null>(null);

	isAdded = computed(() => {
		// Если есть форсированный оверрайд — он главнее
		const addedOverrideValue = this.addedOverride();
		if (addedOverrideValue !== null) return addedOverrideValue;

		// Источник истины — только basketItem (сервер) или локальный override
		return !!this.offer?.basketItem?.id;
	});

	addedQuantity = computed(() => {
		// Если есть basketItem — источник истины количество из него
		if (this.offer?.basketItem?.id) return this.offer.basketItem?.quantity || 0;

		const override = this.addedOverride();
		if (override !== null) {
			if (override === true) {
				const q = this.quantityOverride();
				return q ?? (this.offer ? this.offers.getAddedQuantity(this.offer) : 0);
			}
			return 0;
		}
		return this.offer ? this.offers.getAddedQuantity(this.offer) : 0;
	});

	onToggle() {
		if (this.disabled || !this.offer?.id || this.readonly) return;

		const hasBasketItem = !!this.offer?.basketItem?.id;

		// Важно: вычисляем next только локально — НЕ вызываем глобальные фасадные проверки
		const next = !(this.addedOverride() ?? hasBasketItem);
		// Передаем basketId и hitId если они указаны, иначе используются значения по умолчанию
		const basketIdParam = this.basketId ?? undefined;
		const hitIdParam = this.hitId ?? undefined;

		if (this.control === 'toggle') {
			if (next) {
				this.addedOverride.set(true);
				this.quantityOverride.set(this.quantity);
				this.offers.addItemToBasket(
					this.offer,
					this.quantity,
					this.avia,
					basketIdParam,
					hitIdParam,
				);
			} else {
				this.addedOverride.set(false);
				this.quantityOverride.set(0);
				this.quantity = 1;
				this.offers.removeItemFromBasket(this.offer, basketIdParam);
			}
		} else if (this.control === 'remove') {
			if (this.isAdded()) {
				this.addedOverride.set(false);
				this.quantityOverride.set(0);
				this.quantity = 1;
				this.offers.removeItemFromBasket(this.offer, basketIdParam);
			}
		}
	}

	onQuantityInput(event: Event) {
		const value = (event.target as HTMLInputElement).value;
		const parsed = Number(value);
		if (!Number.isFinite(parsed)) return;
		if (parsed < 1) return;
		this.quantity = parsed;
	}

	onQuantityBlur(event: Event) {
		const input = event.target as HTMLInputElement;
		const parsed = Number(input.value);
		if (!Number.isFinite(parsed) || parsed < 1) {
			input.value = String(this.quantity || 1);
		}
	}
}
