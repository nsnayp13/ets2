import { Resolver, Int, ResolveField, Parent } from '@nestjs/graphql';
import { Injectable } from '@nestjs/common';
import { UserExtOutput } from './model/user-ext.output';

@Injectable()
@Resolver(() => UserExtOutput)
export class UserExtResolver {
	@ResolveField(() => Int, { nullable: true })
	providerId(@Parent() userExt: UserExtOutput): number | null {
		return (userExt as any).provider?.id ?? null;
	}
}
