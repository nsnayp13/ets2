import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { UserExtMapper, UserExtService } from '@ets/service';
import { CreateUserExtDto } from './dto/create-user-ext.dto';
import { UpdateUserExtDto } from './dto/update-user-ext.dto';
import { UserExtDto } from './dto/user-ext.dto';
import { UserExtResponse } from '@ets/types';
import { AuthGuard } from '../../guards/auth.guard';
import { UserExtSwagger } from './swagger/user-ext.swagger';

@UserExtSwagger.controller()
@Controller('user-ext')
export class UserExtController {
	constructor(
		private userExtService: UserExtService,
		private userExtMapper: UserExtMapper,
	) {}

	@UserExtSwagger.create()
	@Post()
	async create(@Body() createUserExtDto: CreateUserExtDto): Promise<UserExtResponse> {
		const userExt = await this.userExtService.create(createUserExtDto);
		return this.userExtMapper.entityToResponse(userExt);
	}

	@UserExtSwagger.findAll()
	@UseGuards(AuthGuard)
	@Get()
	async findAll(): Promise<UserExtResponse[]> {
		return (await this.userExtService.findAll()).map(userExt =>
			this.userExtMapper.entityToResponse(userExt),
		);
	}

	@UserExtSwagger.findOne()
	@Get('/:id')
	async user(@Param() params: Pick<UserExtDto, 'id'>): Promise<UserExtResponse> {
		const userExt = await this.userExtService.findOne(params.id);
		return this.userExtMapper.entityToResponse(userExt);
	}

	@UserExtSwagger.update()
	@Put(':id')
	update(@Param('id') id: number, @Body() updateUserExtDto: UpdateUserExtDto) {
		return this.userExtService.update(id, updateUserExtDto);
	}

	@UserExtSwagger.delete()
	@Delete(':id')
	delete(@Param('id') id: number): Promise<boolean> {
		return this.userExtService.delete(id);
	}
}
