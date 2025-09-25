import { ApiProperty } from '@nestjs/swagger';
import { UserCreateInterface } from '@ets/service';

export class UserCreateDto implements UserCreateInterface {
	@ApiProperty({ example: 1, required: false })
	headId?: number;

	@ApiProperty({ example: 'Иван' })
	name: string;

	@ApiProperty({ example: 'Петрович', required: false })
	secondName?: string;

	@ApiProperty({ example: 'Иванов' })
	lastName: string;

	@ApiProperty({ example: true })
	active: boolean;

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
