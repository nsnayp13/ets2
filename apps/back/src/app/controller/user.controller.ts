import {ApiParam, ApiResponse, ApiTags} from "@nestjs/swagger";
import {Body, Controller, Get, Param, Post} from "@nestjs/common";
import {UserMapper} from "../service/user/user.mapper";
import {UserDto, UserCreateDto} from "../service/user/user.dto";
import {UserService} from "../service/user/user.service";
import {UserEntity} from "../service/user/user.entity";

@ApiTags('users')
@Controller('users')
export class UserController {

  constructor(private userService: UserService, private userMapper: UserMapper) {
  }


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


  @ApiResponse({
    status: 200,
    description: 'Сотрудники',
    type: UserDto,
    isArray: true
  })
  @Get()
  async users(): Promise<Array<UserDto>> {
    return (await this.userService.getRepo().findAll({populate: ['department.userHead']})).map(user => this.userMapper.entityToResponse(user))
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
    const user = (await this.userService.getRepo().findOne(params.id, {populate: ['department.userHead']}))
    return this.userMapper.entityToResponse(user)
  }


  @ApiResponse({
    status: 201,
    description: 'Создать сотрудника',
  })
  @Post()
  async userCreate(@Body() body: UserCreateDto): Promise<UserDto> {
    this.userService
    const userCreate = await this.userService.create(body);
    const user = (await this.userService.getRepo().findOne(userCreate.id, {populate: ['department.userHead']}))
    return this.userMapper.entityToResponse(user)
  }


}
