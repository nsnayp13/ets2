import { IsNotEmpty, IsString } from 'class-validator';

import {ApiProperty} from "@nestjs/swagger";
import { UserExtID } from '@ets/types';

export class CreateCallProviderDto {
  id: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Провайдер' })
  name: UserExtID;
}



