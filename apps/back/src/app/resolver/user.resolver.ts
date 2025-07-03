import { Query, Resolver, Mutation, Args, Int } from '@nestjs/graphql';
import { UserService, User, UserCreateInput, UserUpdateInput } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';

@Resolver(() => User)
export class UserResolver {
	constructor(private userService: UserService) {}

	@Query(() => [User])
	async users() {
		return this.userService.findAll();
	}

	@Query(() => User, { nullable: true })
	async user(@Args('id', { type: () => Int }) id: number) {
		return this.userService.findOne(id);
	}

	@Mutation(() => User)
	@UseGuards(AuthGuard)
	async createUser(@Args('input') input: UserCreateInput) {
		return this.userService.create({
			name: input.name,
			lastName: input.lastName ?? '',
			active: input.active ?? true,
		});
	}

	@Mutation(() => User)
	@UseGuards(AuthGuard)
	async updateUser(@Args('input') input: UserUpdateInput) {
		return this.userService.update(input.id, {
			name: input.name ?? '',
			lastName: input.lastName ?? '',
			active: input.active ?? true,
		});
	}

	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async deleteUser(@Args('id', { type: () => Int }) id: number) {
		return this.userService.delete(id);
	}
}
