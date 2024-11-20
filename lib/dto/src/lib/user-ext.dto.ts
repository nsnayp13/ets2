import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

import {ApiProperty} from "@nestjs/swagger";
import { UserExtID } from '@ets/types';

export class CreateUserExtDto {
  id: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({example: 'Иванов'})
  user: UserExtID;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({example: 'ivanov@mail.ru'})
  provider: UserExtID;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({example: 'ivanov@mail.ru'})
  ext: string;
}

export class UpdateUserExtDto {
  @IsString()
  @IsOptional()
  @ApiProperty({example: 'Иванов'})
  name?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({example: 'ivanov@mail.ru'})
  email?: string;
}


