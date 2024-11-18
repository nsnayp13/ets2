import {ApiResponse, ApiTags} from "@nestjs/swagger";
import {Controller, Get} from "@nestjs/common";
import {UserDto} from "@ets/types";
import {UserService} from "@ets/service";

@ApiTags('users')
@Controller('users')
export class UserController {


  constructor(private userService: UserService) {
  }

  @ApiResponse({
    status: 200,
    description: 'Сотрудники',
    type: UserDto,
    isArray: true
  })
  @Get()
  async usersGet(): Promise<Array<UserDto>> {
    return (await this.userService.findAll()).map(user => ({
      name: user.name,
      lastName: user.lastName,
      active: user.active
    }))
  }

}
