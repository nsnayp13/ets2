import { Query, Resolver } from '@nestjs/graphql';
import { UserService } from './user.service';
import { User } from './user.model';

@Resolver(() => User)
export class UserResolver {
	constructor(private userService: UserService) {}

	@Query(() => [User])
	async users() {
		// console.log('resolver', this.userService.findAllMidW());

		const users = await this.userService.findAllMidW();
		console.log('resolver', users);

		return this.userService.findAllMidW();
		// return this.userService.findAll();
	}
}
