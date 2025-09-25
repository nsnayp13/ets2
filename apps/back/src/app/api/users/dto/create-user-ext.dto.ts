import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';
import { CreateUserExtInterface } from '@ets/service';

export class CreateUserExtDto implements CreateUserExtInterface {
	@ApiProperty({ example: '1' })
	@IsNumber()
	userId: number;

	@ApiProperty({ example: '1' })
	@IsNumber()
	providerId: number;

	@ApiProperty({ example: '1' })
	@IsString()
	ext: string;
}
