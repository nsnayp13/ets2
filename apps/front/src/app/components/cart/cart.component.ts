import { ChangeDetectionStrategy, Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartItemComponent } from './cart-item/cart-item.component';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

type CreateBasketFormGroup = FormGroup<{
	title: FormControl<string>;
	visible: FormControl<boolean>;
}>;

@Component({
	selector: 'ets-cart',
	imports: [CommonModule, ReactiveFormsModule, CartItemComponent],
	templateUrl: './cart.component.html',
	styleUrl: './cart.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class CartComponent {
	@Input({ required: true }) baskets!: BasketModel[];
	@Input() offers: OfferCalculated[] = [];
	@Output() selectBasket = new EventEmitter<string>();
	@Input() showCreateForm = false;
	@Input() createBasketForm!: CreateBasketFormGroup;
	@Input() creatingBasket = false;
	@Input() creationError: string | null = null;
	@Output() toggleCreateForm = new EventEmitter<boolean>();
	@Output() submitCreateBasket = new EventEmitter<void>();
	@Output() cancelCreateBasket = new EventEmitter<void>();

	onSelectBasket(id: string) {
		this.selectBasket.emit(id);
	}

	onToggleCreate(show: boolean) {
		this.toggleCreateForm.emit(show);
	}

	onSubmitCreate() {
		this.submitCreateBasket.emit();
	}

	onCancelCreate() {
		this.cancelCreateBasket.emit();
	}

	// Количество товаров в корзине
	get totalItemsCount(): number {
		return this.offers.length;
	}
}
