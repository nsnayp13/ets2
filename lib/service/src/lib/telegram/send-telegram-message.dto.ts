import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class SendTelegramMessageDto {
	@IsArray()
	@IsNumber({}, { each: true })
	userIds: number[];

	@IsString()
	@IsNotEmpty()
	content: string;
}
