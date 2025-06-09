import { Field, ID, ObjectType } from '@nestjs/graphql';
import { ItemModel } from './item.model';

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

	@Field(() => [ItemModel])
	items: ItemModel[];
}
