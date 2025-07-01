import { Query, Resolver } from '@nestjs/graphql';
import { UserService, User } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';

@Resolver(() => User)
export class UserResolver {
	constructor(
		private readonly em: EntityManager,
		private userService: UserService,
	) {}

	@Query(() => [User])
	@CreateRequestContext()
	async users() {
		return this.userService.findAll();
	}
}
