import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ComponentRightModel } from '../rights/component-right.model';

@ObjectType()
export class ProfileModel {
	@Field(() => Int)
	id: number;

	@Field(() => [ComponentRightModel], { nullable: true })
	componentRights?: ComponentRightModel[];
}
