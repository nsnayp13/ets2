import { Field, ID, ObjectType, InputType } from '@nestjs/graphql';
import { OfferCalculated } from '../../offer-calculated/offer-calculated.model';

@InputType()
export class CreateBasketInput {
	@Field(() => String, { nullable: true, description: 'Название корзины' })
	title?: string;

	@Field(() => Boolean, { nullable: true, description: 'Видимость корзины для клиента' })
	visible?: boolean;
}

@InputType()
export class AddItemToBasketInput {
	@Field(() => Number, { description: 'ID корзины, в которую добавляется товар' })
	basketId: number;

	@Field(() => Number, { description: 'ID оффера (предложения), который добавляется' })
	offerId: number;

	@Field(() => Number, { description: 'Количество товара для добавления' })
	qty: number;

	@Field(() => Number, { description: 'Цена товара на момент добавления' })
	price: number;
}

@ObjectType()
export class BasketModel {
	@Field(() => ID, { description: 'Уникальный идентификатор корзины' })
	id: number;

	@Field(() => String, { nullable: true, description: 'Название корзины' })
	title?: string;

	@Field(() => Date, { nullable: true, description: 'Дата создания корзины' })
	dc?: Date;

	@Field(() => Number, {
		nullable: true,
		description: 'Статус корзины (например, активна/закрыта)',
	})
	status?: number;

	@Field(() => Boolean, { nullable: true, description: 'Признак активности корзины' })
	active?: boolean;

	@Field(() => String, { nullable: true, description: 'ID владельца корзины' })
	ownerId?: string;

	@Field(() => Boolean, { nullable: true, description: 'Видимость корзины для пользователя' })
	visible?: boolean;

	@Field(() => String, {
		nullable: true,
	})
	numberListId?: string;

	@Field(() => [OfferCalculated], {
		description: 'Список рассчитанных предложений (товаров) в корзине',
	})
	offers: OfferCalculated[];

	@Field(() => Number, { description: 'Сумма корзины', nullable: true })
	sum?: number;
}
