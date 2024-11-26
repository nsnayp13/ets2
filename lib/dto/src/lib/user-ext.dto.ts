import {ApiProperty} from "@nestjs/swagger";
import { UserExt, UserExtFields, UserExtID } from '@ets/types';

export class CreateUserExtDto implements UserExtFields  {
  @ApiProperty({example: 'Иванов'})
  userId: UserExtID;

  @ApiProperty({example: 'ivanov@mail.ru'})
  providerId: UserExtID;

  @ApiProperty({example: '1'})
  ext: string;
}

export class UpdateUserExtDto implements UserExtFields {
  @ApiProperty({example: 'Иванов'})
  userId: UserExtID;

  @ApiProperty({example: 'ivanov@mail.ru'})
  providerId: UserExtID;

  @ApiProperty({example: '1'})
  ext: string;
}


export class UserExtDto extends CreateUserExtDto implements UserExt {

  @ApiProperty({example: 1})
  id: number;

  // @ApiProperty({example: 'Иванов'})
  // userId: UserExtID;
  //
  // @ApiProperty({example: 'ivanov@mail.ru'})
  // providerId: UserExtID;
  //
  // @ApiProperty({example: '1'})
  // ext: string;
}


