import { ApiProperty } from '@nestjs/swagger';
import { UserResponse } from '@ets/types';

export class UserCreateDto implements Omit<UserResponse, 'id'> {
	@ApiProperty({ example: 'Иван' })
	name: string;

	@ApiProperty({ example: 'Иванов' })
	lastName: string;

	@ApiProperty({ example: 'true' })
	active: boolean;

	@ApiProperty({ example: '1', required: false })
	headId?: number;
}

export class UserUpdateDto extends UserCreateDto implements Omit<UserResponse, 'id'> {}

export class UserDto extends UserCreateDto implements UserResponse {
	@ApiProperty({ example: 1 })
	id: number;
}
