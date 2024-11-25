import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserExtService } from '@ets/service';
import { CreateUserExtDto, UpdateUserExtDto, UserCreateDto, UserDto } from '@ets/dto';
import { UserExt, UserID } from '@ets/types';

@ApiTags('UserExt')
@Controller('user-ext')
export class UserExtController {
  private users = [];

  constructor(private userExtService: UserExtService) {}

  @ApiResponse({
    status: 201,
    description: 'Создать сотрудника',
    type: CreateUserExtDto,
  })
  @Post()
  async create(@Body() createUserExtDto: CreateUserExtDto) {
    console.log("createUserExtDto", createUserExtDto);
    // return {...createUserExtDto, ...{id: 0}}
  }

  // @Post()
  // async userCreate(@Body() body: UserCreateDto): Promise<UserDto> {
  //   return {...body, ...{id: 0}}
  // }

  @ApiResponse({
    status: 200,
    description: 'Сотрудники',
    type: CreateUserExtDto,
    isArray: true
  })
  @Get()
  async findAll() {
    return (await this.userExtService.findAll()).map(user => ({
      id: user.id,
      user: user.user,
      provider: user.provider,
      ext: user.ext
    }))
    // return this.users;
  }

  @ApiResponse({
    status: 200,
    description: 'Сотрудник по id',
    type: CreateUserExtDto,
  })
  @ApiParam({
    name: 'id',
    type: Number, // или UserID, если тип это именно ID
    description: 'ID пользователя',
  })
  @Get('/:id')
  async user(@Param() params: UserID): Promise<CreateUserExtDto> {
    const user = (await this.userExtService.findOne(params.id))
    return {
      id: user.id,
      user: user.user,
      provider: user.provider,
      ext: user.ext
    }
  }

  @ApiResponse({
    status: 201,
    description: 'Обновить сотрудника',
    type: UpdateUserExtDto,
  })
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserExtDto) {
    const userIndex = this.users.findIndex(user => user.id === id);
    if (userIndex === -1) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    this.users[userIndex] = { ...this.users[userIndex], ...updateUserDto };
    return this.users[userIndex];
  }

  @ApiResponse({
      status: 201,
      description: 'Удалить сотрудника',
      type: UpdateUserExtDto,
    })
    @Delete(':id')
    remove(@Param('id') id: string) {
      const userIndex = this.users.findIndex(user => user.id === id);
      if (userIndex === -1) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }
      const deletedUser = this.users.splice(userIndex, 1);
      return deletedUser;
    }
}
