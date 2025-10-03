import { Resolver, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UserExtOutput } from './model/user-ext.output';

@Resolver(() => UserExtOutput)
export class UserExtResolver {
	@ResolveField(() => Int, { nullable: true })
	providerId(@Parent() userExt: any): number | null {
		return userExt.provider?.id ?? null;
	}
}
