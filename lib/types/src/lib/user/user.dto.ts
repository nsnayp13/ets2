import {ApiProperty} from "@nestjs/swagger";
import {UserFields} from "./user.fields";

export class UserDto implements UserFields {
  @ApiProperty({example: 'Иванов'})
  name: string;

  @ApiProperty({example: 'Никита'})
  lastName: string;

  @ApiProperty({example: true})
  active: boolean;
}
