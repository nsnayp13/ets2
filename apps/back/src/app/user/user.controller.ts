import {ApiParam, ApiResponse, ApiTags} from "@nestjs/swagger";
import {Body, Controller, Get, Param, Post} from "@nestjs/common";

import {UserService} from "@ets/service";
import {UserCreateDto, UserDto} from "@ets/dto";
import {UserID} from "@ets/types";
import {UserEntity} from "../../../../../lib/service/src/lib/entity";


type A = {
  a: string
}

type B = {
  a: string
}

// const test = (): A => {
//   return {a: 1} as B
// }

@ApiTags('users')
@Controller('users')
export class UserController {

  constructor(private userService: UserService) {}

  @ApiResponse({
    status: 200,
    description: 'Сотрудники',
    type: UserDto,
    isArray: true
  })
  @Get()
  async users(): Promise<Array<UserDto>> {
    return (await this.userService.findAll()).map(user => ({
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      active: user.active
    }))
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
  async user(@Param() params: UserID): Promise<UserDto> {
    const user = (await this.userService.findOne(params.id))
    return {
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      active: user.active
    }
  }


  @ApiResponse({
    status: 201,
    description: 'Создать сотрудника',
    type: UserDto,
  })
  @Post()
  async userCreate(@Body() body: UserCreateDto): Promise<UserDto> {
   this.userService
    const user = await this.userService.create(body);
    return {
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      active: user.active
    }
  }


}
