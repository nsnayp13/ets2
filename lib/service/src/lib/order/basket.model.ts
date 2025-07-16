import { Field, ID, ObjectType, InputType } from '@nestjs/graphql';
import { OfferCalculated } from '../offer/offer-calculated.model';

@InputType()
export class CreateBasketInput {
	@Field(() => String, { nullable: true })
	title?: string;

	@Field(() => Boolean, { nullable: true })
	visible?: boolean;
}

@InputType()
export class AddItemToBasketInput {
	@Field(() => Number)
	basketId: number;

	@Field(() => Number)
	offerId: number;

	@Field(() => Number)
	qty: number;

	@Field(() => Number)
	price: number;
}

@ObjectType()
export class BasketModel {
	@Field(() => ID)
	id: number;

	@Field(() => String, { nullable: true })
	title?: string;

	@Field(() => Date, { nullable: true })
	dc?: Date;

	@Field(() => Number, { nullable: true })
	status?: number;

	@Field(() => Boolean, { nullable: true })
	active?: boolean;

	@Field(() => String, { nullable: true })
	ownerId?: string;

	@Field(() => Boolean, { nullable: true })
	visible?: boolean;

	@Field(() => String, { nullable: true })
	numberListId?: string;

	@Field(() => [OfferCalculated])
	offers: OfferCalculated[];

	@Field(() => Number, { description: 'Сумма корзины', nullable: true })
	sum?: number;
}
