import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	Input,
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
	styleUrl: './add-basket.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'inline-flex items-center gap-2' },
})
export class AddBasketComponent {
	@Input() offer!: OfferCalculated;
	@Input() quantity = 1;
	@Input() avia = false;
	@Input() disabled = false;

	constructor(private readonly offers: OffersFacade) {}

	private readonly logger = inject(LoggerService);

	private addedOverride = signal<boolean | null>(null);
	private quantityOverride = signal<number | null>(null);

	isAdded = computed(() => {
		const addedOverrideValue = this.addedOverride();
		if (addedOverrideValue !== null) return addedOverrideValue;

		const hasBasketItem = !!this.offer?.basketItem?.id;
		const inFacade = this.offer ? this.offers.isAddedToCart(this.offer) : false;
		return hasBasketItem || inFacade;
	});

	addedQuantity = computed(() => {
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
		if (this.disabled || !this.offer?.id) return;
		if (this.isAdded()) {
			this.addedOverride.set(false);
			this.quantityOverride.set(0);
			this.quantity = 1;
			this.offers.removeItemFromBasket(this.offer);
		} else {
			this.addedOverride.set(true);
			this.quantityOverride.set(this.quantity);
			this.offers.addItemToBasket(this.offer, this.quantity, this.avia);
		}

		// persist overrides per offer for browser back/forward
		try {
			const offerId = this.offer?.id;
			if (offerId) {
				const key = `ets:add:${offerId}`;
				sessionStorage.setItem(
					key,
					JSON.stringify({ added: this.addedOverride(), qty: this.quantityOverride() }),
				);
			}
		} catch (err: unknown) {
			this.logger.warn('Failed to persist add-basket overrides to sessionStorage', err);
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

	// Гидратируем локальные overrides при смене оффера (для корректной работы после Back)
	private hydrateOnOfferChange = effect(() => {
		const offerId = this.offer?.id;
		if (!offerId) {
			this.addedOverride.set(null);
			this.quantityOverride.set(null);
			return;
		}
		try {
			const key = `ets:add:${offerId}`;
			const raw = sessionStorage.getItem(key);
			if (raw) {
				const parsed = JSON.parse(raw) as { added: boolean | null; qty: number | null };
				if (parsed && typeof parsed === 'object') {
					this.addedOverride.set(parsed.added ?? null);
					this.quantityOverride.set(parsed.qty ?? null);
					return;
				}
			}
			this.addedOverride.set(null);
			this.quantityOverride.set(null);
		} catch (err: unknown) {
			this.logger.warn('Failed to hydrate add-basket overrides from sessionStorage', err);
			this.addedOverride.set(null);
			this.quantityOverride.set(null);
		}
	});
}
