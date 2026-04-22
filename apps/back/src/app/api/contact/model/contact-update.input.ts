import { Field, InputType, Int } from '@nestjs/graphql';
import { IsString, IsInt, IsBoolean, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ContactUpdateType } from '@ets/service';
import { ContactCreatePhoneInput } from './contact-create-phone.input';

@InputType()
export class ContactUpdateInput implements ContactUpdateType {
	@Field(() => Int)
	@IsInt()
	id: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	clientId?: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	secondName?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	lastName?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	position?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;

	@Field(() => [ContactCreatePhoneInput], { nullable: true })
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ContactCreatePhoneInput)
	phones?: ContactCreatePhoneInput[];
}
