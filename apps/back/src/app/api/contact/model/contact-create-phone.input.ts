import { Field, InputType } from '@nestjs/graphql';
import { IsString, IsOptional } from 'class-validator';

@InputType()
export class ContactCreatePhoneInput {
	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	phoneNumber?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	ext?: string | null;
}
