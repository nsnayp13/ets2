import {IsNotEmpty, IsString} from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";


export class CreateCallProviderDto {
  id: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({example: 'Провайдер'})
  name: string;
}



