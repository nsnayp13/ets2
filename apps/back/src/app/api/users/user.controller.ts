import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UserMapper, UserService } from '@ets/service';
import { UserCreateDto } from './dto/user-create.dto';
import { UserResponseDto } from './dto/user-response.dto';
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
	async users(): Promise<Array<UserResponseDto>> {
		return (
			await this.userService
				.getRepo()
				.findAll({ populate: ['department.userHead', 'partner'] })
		).map(user => this.userMapper.entityToResponse(user) as UserResponseDto);
	}

	@UserSwagger.user()
	@Get('/:id')
	async user(@Param() params: Pick<UserResponseDto, 'id'>): Promise<UserResponseDto> {
		const user = await this.userService
			.getRepo()
			.findOne(params.id, { populate: ['department.userHead', 'partner'] });
		return this.userMapper.entityToResponse(user) as UserResponseDto;
	}

	@UserSwagger.userCreate()
	@Post()
	async userCreate(@Body() body: UserCreateDto): Promise<UserResponseDto> {
		const userCreate = await this.userService.create(body);
		const user = await this.userService
			.getRepo()
			.findOne(userCreate.id, { populate: ['department.userHead', 'partner'] });
		return this.userMapper.entityToResponse(user) as UserResponseDto;
	}
}
