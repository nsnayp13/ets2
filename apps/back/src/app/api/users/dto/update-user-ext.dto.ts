import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';
import { UpdateUserExtInterface } from '@ets/service';

export class UpdateUserExtDto implements UpdateUserExtInterface {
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
