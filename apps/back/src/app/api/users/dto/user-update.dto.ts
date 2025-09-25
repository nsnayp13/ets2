import { ApiProperty } from '@nestjs/swagger';
import { UserUpdateInterface } from '@ets/service';

export class UserUpdateDto implements UserUpdateInterface {
	@ApiProperty({ example: 1, required: false })
	headId?: number;

	@ApiProperty({ example: 'Иван', required: false })
	name?: string;

	@ApiProperty({ example: 'Петрович', required: false })
	secondName?: string;

	@ApiProperty({ example: 'Иванов', required: false })
	lastName?: string;

	@ApiProperty({ example: true, required: false })
	active?: boolean;

	@ApiProperty({ example: 1, required: false })
	departmentId?: number;

	@ApiProperty({ example: 1, required: false })
	customerId?: number;

	@ApiProperty({ example: 1, required: false })
	partnerId?: number;

	@ApiProperty({ example: 'mail@example.com', required: false })
	email?: string;

	@ApiProperty({ example: '+79998887766', required: false })
	phoneWork?: string;

	@ApiProperty({ example: true, required: false })
	showInListManager?: boolean;

	@ApiProperty({ example: false, required: false })
	showInMonitor?: boolean;
}
