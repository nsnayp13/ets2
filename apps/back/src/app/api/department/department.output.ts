import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class DepartmentOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	title?: string;

	@Field({ nullable: true })
	address?: string;

	@Field({ nullable: true })
	workTime?: string;

	@Field({ nullable: true })
	telephone?: string;

	@Field({ nullable: true })
	email?: string;

	@Field({ nullable: true })
	map?: string;

	@Field(() => Int, { nullable: true })
	timezone?: number;

	@Field({ nullable: true })
	warehouseCode?: string;

	@Field({ nullable: true })
	shortName?: string;

	@Field({ nullable: true })
	linkYaMap?: string;

	@Field({ nullable: true })
	linkYaNavi?: string;
}
