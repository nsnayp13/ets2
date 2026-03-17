import { AccountEntity, UserEntity } from '@ets/service';
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Role } from '../enums/role.enum';

export const AccountCtx = createParamDecorator((data: unknown, context: ExecutionContext) => {
	const ctx = GqlExecutionContext.create(context);
	const request = ctx.getContext().req;
	return request.account as AccountEntity;
});

export const UserCtx = createParamDecorator((data: unknown, context: ExecutionContext) => {
	const ctx = GqlExecutionContext.create(context);
	const request = ctx.getContext().req;
	return request.user as UserEntity;
});

/** Ключи компонентов (string[]), к которым у пользователя есть право. Заполняется в AuthGuard только при наличии User. */
export const ComponentRightsCtx = createParamDecorator((data: unknown, context: ExecutionContext) => {
	const ctx = GqlExecutionContext.create(context);
	const request = ctx.getContext().req;
	return (request?.componentRightsKeys as string[]) ?? [];
});

export const RoleCtx = createParamDecorator((data: unknown, context: ExecutionContext) => {
	const ctx = GqlExecutionContext.create(context);
	const request = ctx.getContext().req;
	return request.role as Role;
});

// Re-export ResolveFields decorators
export { ResolveFields, ResolveFieldsTyped, HasField } from './resolve-fields.decorator';
