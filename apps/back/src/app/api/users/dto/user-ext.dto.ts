import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';
import { UserExtInterface } from '@ets/service';

export class UserExtDto implements UserExtInterface {
	@ApiProperty({ example: 1 })
	@IsNumber()
	id: number;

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
