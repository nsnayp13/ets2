import {
  Body,
  Controller, HttpException,
  HttpStatus,
  Post,
  Res, UnauthorizedException, UseGuards
} from '@nestjs/common';
import {AuthService} from '../service/jwt/auth.service';
import {ApiBearerAuth, ApiBody, ApiProperty, ApiResponse, ApiTags} from "@nestjs/swagger";
import {IsNumber, IsString} from "class-validator";
import {JwtAuthGuard} from "../service/jwt/jwt-auth.guard";

import {JwtPayloadType} from "../service/jwt/jwt.type";
import {JwtPayload} from '../service/jwt/jwt-payload.decorator';
import {JwtToken} from "../service/jwt/jwt-token.decorator";
import {JwtService} from "../service/jwt/jwt.service";


export class SignInDto {
  @ApiProperty({example: 'test@etsgroup.ru', type: 'string', description: 'email', required: true})
  @IsString()
  email: string

  @ApiProperty({example: 'PassWord12', type: 'string', description: 'password', required: true})
  @IsString()
  password: string
}

export class SignUpDto {
  @ApiProperty({example: 'test@etsgroup.ru', type: 'string', description: 'email', required: true})
  @IsString()
  email: string

  @ApiProperty({example: 'PassWord12', type: 'string', description: 'password', required: true})
  @IsString()
  password: string

  @ApiProperty({example: '9997771122', type: 'number', description: 'phone', required: true})
  @IsNumber()
  phone: number

  @ApiProperty({example: '1', type: 'number', description: 'Id подразделения', required: true})
  @IsNumber()
  departmentId: number
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {
  }


  @ApiResponse({
    status: 201,
    description: 'Токен',
    type: String,
  })
  @ApiResponse({
    status: 405,
    description: 'Исключение в переданных данных',
    type: String,
    example: ''
  })
  @ApiResponse({
    status: 401,
    description: 'Авторизация не пройдена',
    type: String,
  })
  @ApiBody({
    type: SignInDto,
    description: 'Логопас',
  })
  @Post('signin')
  async signin(@Body() body, @Res() res) {
    const tokens = await this.authService.signin(body.email, body.password);
    //await this.authService.setCookie(res, jwt);
    res.status(HttpStatus.OK).json({...tokens});
  }

  @ApiBody({
    type: SignUpDto,
    description: 'Данные для регистрации',
  })
  @Post('signup')
  async signup(@Body() body: SignUpDto, @Res() res) {
    const tokens = await this.authService.signup(body.email.trim(), body.password, body.phone, body.departmentId);
    //await this.authService.setCookie(res, jwt);
    res.status(HttpStatus.OK).json({...tokens});
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('refresh_token')
  async refresh(@JwtPayload() payload: JwtPayloadType, @JwtToken() token: string) {
    const refreshToken = await this.jwtService.find(token);
    if (!refreshToken) {
      throw new UnauthorizedException({description: `Токен не существует`});
    }
    const accessToken = this.jwtService.jwtAccessCreate(payload);
    return {accessToken}
  }


}
