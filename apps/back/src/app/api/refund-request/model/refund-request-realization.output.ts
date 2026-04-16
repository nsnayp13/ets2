import { Field, Int, ObjectType } from '@nestjs/graphql';

/** Связанная реализация (`ordr.realization`); id из `RefundRequestEntity.realization`. */
@ObjectType()
export class RefundRequestRealizationOutput {
	@Field(() => Int)
	id!: number;
}
