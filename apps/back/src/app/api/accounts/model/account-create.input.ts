import { Field, Int, InputType } from '@nestjs/graphql';
import { AccountCreateWithClientType } from '@ets/service';
import { IsString, IsInt, IsBoolean, IsOptional, IsEmail, IsNumber } from 'class-validator';

@InputType()
export class AccountCreateInput implements AccountCreateWithClientType {
	@Field(() => Int)
	@IsInt()
	clientId: number;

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

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	active?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	apiEnabled?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	complexEnabled?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	hideCheap?: boolean;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	hideCheapValue?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	maxHitCount?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	minOrderSum?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	branchId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	contractorDefaultId?: number;
}
