import { Field, Int, InputType } from '@nestjs/graphql';
import { AccountUpdateType } from '@ets/service';
import { IsString, IsInt, IsBoolean, IsOptional, IsEmail } from 'class-validator';

@InputType()
export class AccountUpdateInput implements AccountUpdateType {
	@Field(() => Int)
	@IsInt()
	id: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsEmail()
	email?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	phone?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	apiEnabled?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	secondName?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	lastName?: string;
}
