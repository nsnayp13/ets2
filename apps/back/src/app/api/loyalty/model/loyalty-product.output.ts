import { Field, Int, ObjectType } from '@nestjs/graphql';
import { LoyaltyProductImageOutput } from './loyalty-product-image.output';
import { LoyaltyProductParamOutput } from './loyalty-product-param.output';
import { FileOutput } from '../../file/model/file.output';

/**
 * LoyaltyProduct Output
 *
 * @description GraphQL ObjectType модель для продуктов лояльности
 * Содержит основные данные и связанные массивы images и products
 */
@ObjectType()
export class LoyaltyProductOutput {
	@Field()
	id!: string;

	@Field()
	name!: string;

	@Field({ nullable: true })
	description?: string;

	@Field()
	price!: number;

	@Field(() => Int, { nullable: true })
	typeId?: number;

	@Field()
	enabled!: boolean;

	@Field()
	selfmade!: boolean;

	@Field()
	basketProgram!: boolean;

	@Field(() => Number, { nullable: true })
	basketProgramMinSum?: number;

	@Field(() => Boolean, { nullable: true })
	onOrder?: boolean;

	@Field(() => Int, { nullable: true })
	max?: number;

	@Field(() => [Int], { nullable: true })
	fileIds?: number[] | null;

	files?: FileOutput[] | null;

	@Field(() => [LoyaltyProductImageOutput], {
		deprecationReason: 'Legacy field. Use fileIds/files from FileEntity instead.',
	})
	images!: LoyaltyProductImageOutput[];

	@Field(() => [LoyaltyProductParamOutput])
	products!: LoyaltyProductParamOutput[];
}
