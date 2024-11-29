import {ApiProperty} from "@nestjs/swagger";
import {UserExtResponse} from '@ets/types';

export class CreateUserExtDto implements Omit<UserExtResponse, 'id'> {
  @ApiProperty({example: '1'})
  userId: number;

  @ApiProperty({example: '1'})
  providerId: number;

  @ApiProperty({example: '1'})
  ext: string;
}

export class UpdateUserExtDto extends CreateUserExtDto implements Omit<UserExtResponse, 'id'> {
}

export class UserExtDto extends CreateUserExtDto implements UserExtResponse {
  @ApiProperty({example: 1})
  id: number;
}


