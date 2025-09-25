import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendTelegramMessageDto {
	@IsArray()
	@IsNumber({}, { each: true })
	@ApiProperty({ example: [1, 2, 3], description: 'Массив ID пользователей' })
	userIds: number[];

	@IsString()
	@IsNotEmpty()
	@ApiProperty({ example: 'Текст сообщения', description: 'Содержимое сообщения' })
	content: string;
}
