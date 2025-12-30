import { ObjectType, Field, Float } from '@nestjs/graphql';

@ObjectType()
export class CurrencyOutput {
	@Field()
	code!: string;

	@Field({ nullable: true })
	name?: string;

	@Field(() => Float)
	rate!: number;

	@Field()
	dt!: Date;

	@Field(() => Number)
	currencyCode!: number;
}
