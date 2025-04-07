import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import { UserMapper } from '../service/user/user.mapper';
import { UserDto, UserCreateDto } from '../service/user/user.dto';
import { UserService } from '../service/user/user.service';
import { UserEntity } from '../service/user/user.entity';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Response } from 'express';

@ApiTags('users')
@Controller('users')
export class UserController {
	constructor(
		private userService: UserService,
		private userMapper: UserMapper,
		private httpService: HttpService,
	) {}

	// @ApiResponse({
	//   status: 200,
	//   description: 'Руководители',
	//   type: UserDto,
	// })
	// @ApiParam({
	//   name: 'id',
	//   type: Number, // или UserID, если тип это именно ID
	//   description: 'ID пользователя',
	// })
	// @Get('/heads')
	// async heads(@Param() params: Pick<UserDto, 'id'>): Promise<UserDto> {
	//
	//
	//   const users = await this.userService.getRepo().findAll({populate:['department.userHead']})
	//   return this.userMapper.entityToResponse(user)
	// }

	// @Get('/:id/profile.jpg')
	// async photo(@Res() res: Response, @Param() params: Pick<UserDto, 'id'>): Promise<any> {
	// 	const user = await this.userService.findOne(params.id);
	//
	// 	const imageUrl = `http://old.etsgroup.ru/img/${user.customerId ?? 2}.jpg`;
	//
	// 	try {
	// 		const response = await firstValueFrom(
	// 			this.httpService.get(imageUrl, { responseType: 'stream' }),
	// 		);
	// 		res.setHeader('Content-Type', response.headers['content-type']);
	// 		res.setHeader('Content-Length', response.headers['content-length']);
	// 		response.data.pipe(res);
	// 	} catch (err) {
	// 		return res.status(404).send({});
	// 	}
	// }

	@ApiResponse({
		status: 200,
		description: 'Сотрудники',
		type: UserDto,
		isArray: true,
	})
	@Get()
	async users(): Promise<Array<UserDto>> {
		return (
			await this.userService
				.getRepo()
				.findAll({ populate: ['department.userHead', 'partner'] })
		).map(user => this.userMapper.entityToResponse(user));
	}

	@ApiResponse({
		status: 200,
		description: 'Сотрудник по id',
		type: UserDto,
	})
	@ApiParam({
		name: 'id',
		type: Number, // или UserID, если тип это именно ID
		description: 'ID пользователя',
	})
	@Get('/:id')
	async user(@Param() params: Pick<UserDto, 'id'>): Promise<UserDto> {
		const user = await this.userService
			.getRepo()
			.findOne(params.id, { populate: ['department.userHead', 'partner'] });
		return this.userMapper.entityToResponse(user);
	}

	@ApiResponse({
		status: 201,
		description: 'Создать сотрудника',
	})
	@Post()
	async userCreate(@Body() body: UserCreateDto): Promise<UserDto> {
		this.userService;
		const userCreate = await this.userService.create(body);
		const user = await this.userService
			.getRepo()
			.findOne(userCreate.id, { populate: ['department.userHead'] });
		return this.userMapper.entityToResponse(user);
	}
}
