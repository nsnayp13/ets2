import {ApiProperty} from "@nestjs/swagger";
import {UserExtResponse} from '@ets/types';
import { IsNumber, IsString } from 'class-validator';

export class CreateUserExtDto implements Omit<UserExtResponse, 'id'> {
  @ApiProperty({example: '1'})
  @IsNumber()
  userId: number;

  @ApiProperty({example: '1'})
  @IsNumber()
  providerId: number;

  @ApiProperty({example: '1'})
  @IsString()
  ext: string;
}

export class UpdateUserExtDto extends CreateUserExtDto implements Omit<UserExtResponse, 'id'> {
}

export class UserExtDto extends CreateUserExtDto implements UserExtResponse {
  @ApiProperty({example: 1})
  id: number;
}


