import { AccountEntity, UserEntity } from '@ets/service';
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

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

// Re-export ResolveFields decorators
export { ResolveFields, ResolveFieldsTyped, HasField } from './resolve-fields.decorator';
