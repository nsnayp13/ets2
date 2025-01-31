import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserExtMapper } from '../service/user-ext/user-ext.mapper';
import { UserExtResponse } from '@ets/types';
import { UserExtService } from '../service/user-ext/user-ext.service';
import { CreateUserExtDto, UpdateUserExtDto, UserExtDto } from '../service/user-ext/user-ext.dto';
import { JwtAuthGuard } from '../service/jwt/jwt-auth.guard';

@ApiTags('UserExt')
@Controller('user-ext')
export class UserExtController {
	constructor(
		private userExtService: UserExtService,
		private userExtMapper: UserExtMapper,
	) {}

	@ApiResponse({
		status: 201,
		description: 'Создать ext сотрудника',
		type: CreateUserExtDto,
	})
	@Post()
	async create(@Body() createUserExtDto: CreateUserExtDto): Promise<UserExtResponse> {
		const userExt = await this.userExtService.create(createUserExtDto);
		return this.userExtMapper.entityToResponse(userExt);
	}

	@UseGuards(JwtAuthGuard)
	@ApiResponse({
		status: 200,
		description: 'ext Сотрудники',
		type: UserExtDto,
		isArray: true,
	})
	@Get()
	async findAll(): Promise<UserExtResponse[]> {
		return (await this.userExtService.findAll()).map(userExt =>
			this.userExtMapper.entityToResponse(userExt),
		);
	}

	@ApiResponse({
		status: 200,
		description: 'ext Сотрудник по id',
		type: UserExtDto,
	})
	@ApiParam({
		name: 'id',
		type: Number, // или UserID, если тип это именно ID
		description: 'ID пользователя',
	})
	@Get('/:id')
	async user(@Param() params: Pick<UserExtDto, 'id'>): Promise<UserExtResponse> {
		const userExt = await this.userExtService.findOne(params.id);
		return this.userExtMapper.entityToResponse(userExt);
	}

	@ApiResponse({
		status: 201,
		description: 'Обновить ext сотрудника',
		type: UpdateUserExtDto,
	})
	@Put(':id')
	update(@Param('id') id: number, @Body() updateUserExtDto: UpdateUserExtDto) {
		return this.userExtService.update(id, updateUserExtDto);
	}

	@ApiResponse({
		status: 201,
		description: 'Удалить ext сотрудника',
	})
	@Delete(':id')
	delete(@Param('id') id: number): Promise<boolean> {
		return this.userExtService.delete(id);
	}
}
