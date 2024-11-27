import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserExtService } from '@ets/service';
import { UpdateUserExtDto, UserExtDto } from '@ets/dto';
import { ID, UserExtID } from '@ets/types';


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
  async create(@Body() body: UserExtDto) {
    console.log("createUserExtDto", body);
    // return {...body, ...{id: 0}}

    console.log('body', body);

    const userExt = await this.userExtService.createUserExt(body);

    return {
      id: userExt.id,
      ext: userExt.ext,
    }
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

    console.log('findAll');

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

    console.log('userExt', userExt);

    return {
      id: userExt.id,
      userId: userExt.user.id,
      providerId: userExt.provider.id,
      ext: userExt.ext
    }
  }

  @ApiResponse({
    status: 201,
    description: 'Обновить сотрудника',
    type: UpdateUserExtDto,
  })
  @Put(':id')
  update(
    @Param('id') id: ID<UserExtID>,
    @Body() updateUserExtDto: UpdateUserExtDto
  ) {

    console.log("update", updateUserExtDto);

    return this.userExtService.updateUserExt(id, updateUserExtDto);
  }

  @ApiResponse({
    status: 201,
    description: 'Удалить сотрудника',
    type: UpdateUserExtDto,
  })
  @Delete(':id')
  delete(
    @Param('id') id: ID<UserExtID>
  ): Promise<boolean> {

    console.log("delete", id);

    return this.userExtService.deleteUserExt(id);
  }
}
