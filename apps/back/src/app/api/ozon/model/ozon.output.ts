import { ObjectType, Field, ID, Int } from '@nestjs/graphql';
import { OzonBrandRateOutput } from './ozon-brand-rate.output';
import { OzonDepartmentOutput } from './ozon-department.output';

@ObjectType()
export class OzonOutput {
	@Field(() => ID)
	id: string;

	@Field(() => Int)
	contactPersonId: number;

	@Field(() => Int)
	phoneId: number;

	@Field()
	approved: boolean;

	@Field(() => Date)
	dateCreate: Date;

	@Field(() => [OzonBrandRateOutput], { nullable: true })
	brandRates?: OzonBrandRateOutput[] | null;

	@Field(() => [OzonDepartmentOutput], { nullable: true })
	departments?: OzonDepartmentOutput[] | null;
}
