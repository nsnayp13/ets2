import {User, UserFields, UserID} from "@ets/types";


import {ApiProperty} from "@nestjs/swagger";


export class UserCreateDto implements UserFields {
  @ApiProperty({example: 'Иванов'})
  name: string;

  @ApiProperty({example: 'Никита'})
  lastName: string;

  @ApiProperty({example: true})
  active: boolean;
}


export class UserDto extends UserCreateDto implements User {

  @ApiProperty({example: 1})
  id: number;

  // @ApiProperty({example: 'Иванов'})
  // name: string;
  //
  // @ApiProperty({example: 'Никита'})
  // lastName: string;
  //
  // @ApiProperty({example: true})
  // active: boolean;
}
