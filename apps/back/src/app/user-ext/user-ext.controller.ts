import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserExtService } from '@ets/service';
import { CreateUserExtDto, UpdateUserExtDto, UserExtDto } from '@ets/dto';
import { UserExtID } from '@ets/types';


@ApiTags('UserExt')
@Controller('user-ext')
export class UserExtController {
  private users = [];

  constructor(private userExtService: UserExtService) {}

  @ApiResponse({
    status: 201,
    description: 'Создать сотрудника',
    type: UserExtDto,
  })
  @Post()
  async create(@Body() body: CreateUserExtDto) {
    console.log("createUserExtDto", body);
    // return {...body, ...{id: 0}}
  }

  @ApiResponse({
    status: 200,
    description: 'Сотрудники',
    type: UserExtDto,
    isArray: true
  })
  @Get()
  async findAll() { // : Promise<UserExtDto>
    // (await this.userExtService.findAll()).map(value => console.log("value v", value));
    return (await this.userExtService.findAll())
      .map(user => ({
        id: user.id,
        userId: user.user.id,
        providerId: user.provider.id,
        ext: user.ext
      }));
  }

  @ApiResponse({
    status: 200,
    description: 'Сотрудник по id',
    type: UserExtDto,
  })
  @ApiParam({
    name: 'id',
    type: Number, // или UserID, если тип это именно ID
    description: 'ID пользователя',
  })
  @Get('/:id')
  async user(@Param() params: UserExtID){ //: Promise<UserExtDto>
    const userExt = (await this.userExtService.findOne(params.id))

    // console.log('userExt', userExt);

    return {
      id: userExt.id,
      userId: userExt.user.id,
      providerId: userExt.provider.id,
      ext: userExt.ext
    }
  }

  // @ApiResponse({
  //   status: 201,
  //   description: 'Обновить сотрудника',
  //   type: UpdateUserExtDto,
  // })
  // @Patch(':id')
  // update(@Param('id') id: UserExtID, @Body() updateUserDto: UpdateUserExtDto) {
  //   const userIndex = this.users.findIndex(user => user.id === id);
  //   if (userIndex === -1) {
  //     throw new NotFoundException(`User with ID ${id} not found`);
  //   }
  //   this.users[userIndex] = { ...this.users[userIndex], ...updateUserDto };
  //   return this.users[userIndex];
  // }

  // @ApiResponse({
  //   status: 201,
  //   description: 'Удалить сотрудника',
  //   type: UpdateUserExtDto,
  // })
  // @Delete(':id')
  // remove(@Param('id') id: UserExtID): UserExtID {
  //   return this.userExtService.remove(id);
  // }

}
