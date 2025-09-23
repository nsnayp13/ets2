import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UserMapper, UserDto, UserCreateDto, UserService } from '@ets/service';
import { UserSwagger } from './swagger/user.swagger';

@UserSwagger.controller()
@Controller('users')
export class UserController {
	constructor(
		private userService: UserService,
		private userMapper: UserMapper,
	) {}

	@UserSwagger.users()
	@Get()
	async users(): Promise<Array<UserDto>> {
		return (
			await this.userService
				.getRepo()
				.findAll({ populate: ['department.userHead', 'partner'] })
		).map(user => this.userMapper.entityToResponse(user));
	}

	@UserSwagger.user()
	@Get('/:id')
	async user(@Param() params: Pick<UserDto, 'id'>): Promise<UserDto> {
		const user = await this.userService
			.getRepo()
			.findOne(params.id, { populate: ['department.userHead', 'partner'] });
		return this.userMapper.entityToResponse(user);
	}

	@UserSwagger.userCreate()
	@Post()
	async userCreate(@Body() body: UserCreateDto): Promise<UserDto> {
		const userCreate = await this.userService.create(body);
		const user = await this.userService
			.getRepo()
			.findOne(userCreate.id, { populate: ['department.userHead', 'partner'] });
		return this.userMapper.entityToResponse(user);
	}
}
