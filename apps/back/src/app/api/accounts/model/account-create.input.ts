import { Field, Int, InputType } from '@nestjs/graphql';
import { AccountCreateWithClientType } from '@ets/service';
import { Transform } from 'class-transformer';
import { IsString, IsInt, IsBoolean, IsOptional, IsEmail, IsNumber } from 'class-validator';

/** Пустые строки из GraphQL/клиента приводим к undefined, иначе @IsEmail() падает на "". */
function emptyStringToUndefined({ value }: { value: unknown }): unknown {
	if (value === null) {
		return undefined;
	}
	if (typeof value === 'string') {
		const t = value.trim();
		return t === '' ? undefined : t;
	}
	return value;
}

@InputType()
export class AccountCreateInput implements AccountCreateWithClientType {
	@Field(() => Int)
	@IsInt()
	clientId: number;

	@Field({ nullable: true })
	@IsOptional()
	@Transform(emptyStringToUndefined)
	@IsEmail()
	email?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@Transform(emptyStringToUndefined)
	@IsString()
	phone?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@Transform(emptyStringToUndefined)
	@IsString()
	name?: string;

	@Field({ nullable: true })
	@IsOptional()
	@Transform(emptyStringToUndefined)
	@IsString()
	secondName?: string;

	@Field({ nullable: true })
	@IsOptional()
	@Transform(emptyStringToUndefined)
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
