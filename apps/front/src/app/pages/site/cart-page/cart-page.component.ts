import { ChangeDetectionStrategy, Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';
import { SidebarComponent } from '@ui/components/sidebar/sidebar.component';
import { OfferItemComponent } from '../../../shared/components/offers-list/item/offer-item.component';
import { CartPageFacade } from './cart-page.facade';
import { PointsComponent } from '../../../components/points/points.component';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { take } from 'rxjs/operators';
import { LoggerService } from '../../../core/services/logger.service';

@Component({
	selector: 'ets-cart-page',
	imports: [
		CommonModule,
		CartComponent,
		SidebarComponent,
		OfferItemComponent,
		PointsComponent,
		ReactiveFormsModule,
	],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent implements OnDestroy {
	readonly facade = inject(CartPageFacade);
	private readonly fb = inject(FormBuilder);
	private readonly logger = inject(LoggerService);

	sidebarWidth = '400px';
	creatingBasket = false;
	creationError: string | null = null;
	showCreateForm = false;
	readonly createBasketForm = this.fb.nonNullable.group({
		title: ['', [Validators.required, Validators.maxLength(60)]],
		visible: [true],
	});

	get basketActiveId() {
		return this.facade.basketActiveId;
	}

	get offers() {
		return this.facade.sortedOffers; // Используем отсортированные offers
	}

	get baskets() {
		return this.facade.baskets;
	}

	get totalCartQuantity() {
		// Используем количество товаров из корзины (offers.length)
		return this.facade.offers().length;
	}

	/**
	 * Стабильный ключ для *ngFor: предотвращает переиспользование DOM между разными офферами,
	 * что исключает "перенос" локальных стилей/состояний. Используем уникальный offer.id,
	 * а при его отсутствии — индекс как фоллбек.
	 */
	trackByOfferId = (_: number, offer: { id?: number | string }) => offer?.id ?? _;

	onCreateBasket(): void {
		if (this.creatingBasket) {
			return;
		}
		if (this.createBasketForm.invalid) {
			this.createBasketForm.markAllAsTouched();
			return;
		}

		const { title, visible } = this.createBasketForm.getRawValue();
		const normalizedTitle = title.trim();
		if (!normalizedTitle) {
			this.createBasketForm.controls.title.setValue('', { emitEvent: false });
			this.createBasketForm.controls.title.markAsTouched();
			this.creationError = 'Введите название корзины';
			return;
		}

		this.creatingBasket = true;
		this.creationError = null;
		this.showCreateForm = true;

		this.facade
			.createBasket(normalizedTitle, !!visible)
			.pipe(take(1))
			.subscribe({
				next: () => {
					this.creatingBasket = false;
					this.creationError = null;
					this.createBasketForm.reset({ title: '', visible: true });
					this.createBasketForm.markAsPristine();
					this.showCreateForm = false;
				},
				error: error => {
					this.creatingBasket = false;
					this.creationError = this.getErrorMessage(error);
					this.logger.error('Не удалось создать корзину', error);
				},
			});
	}

	onCancelCreate(): void {
		this.showCreateForm = false;
		this.creationError = null;
		this.creatingBasket = false;
		this.createBasketForm.reset({ title: '', visible: true });
		this.createBasketForm.markAsPristine();
	}

	onToggleCreateForm(show: boolean): void {
		if (show) {
			this.showCreateForm = true;
			this.creationError = null;
		} else {
			this.onCancelCreate();
		}
	}

	private getErrorMessage(error: unknown): string {
		if (!error) return 'Не удалось создать корзину';
		if (typeof error === 'string') return error;
		if (error instanceof Error && error.message) return error.message;
		if (typeof error === 'object') {
			const maybeMessage = (error as { message?: unknown }).message;
			if (typeof maybeMessage === 'string') return maybeMessage;
			if (Array.isArray(maybeMessage)) {
				return maybeMessage.filter(msg => typeof msg === 'string').join(' ');
			}
			const graphQLErrors = (error as { graphQLErrors?: Array<{ message?: string }> })
				.graphQLErrors;
			if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
				const aggregated = graphQLErrors
					.map(err => err?.message)
					.filter((msg): msg is string => Boolean(msg))
					.join(' ');
				if (aggregated) {
					return aggregated;
				}
			}
		}
		return 'Не удалось создать корзину';
	}

	ngOnDestroy() {
		this.facade.destroy();
	}
}
