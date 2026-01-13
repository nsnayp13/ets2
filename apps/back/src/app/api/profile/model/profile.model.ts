import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { ComponentRightModel } from '../../rights/model/component-right.model';

export enum RoleFront {
	CLIENT = 1,
	MANAGER = 2,
}

registerEnumType(RoleFront, {
	name: 'RoleFront', // Имя типа в GraphQL-схеме
	description: 'Роли для фронта, чтобы разграничить кто зашел клиент или сотрудник', // Опциональное описание
});

@ObjectType()
export class ProfileModel {
	@Field(() => Int)
	accountId: number;

	@Field(() => String)
	email: string;

	@Field(() => [ComponentRightModel], { nullable: true })
	componentRights?: ComponentRightModel[];

	@Field(() => RoleFront, { nullable: false })
	role: RoleFront;

	@Field(() => Int, { nullable: true })
	userId?: number | null;
}
