import { Field, InputType, Int } from '@nestjs/graphql';
import { UserCreateType } from '@ets/service';
import { UserExtInput } from './user-ext.input';
import { IsString, IsInt, IsBoolean, IsOptional, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class UserCreateInput implements UserCreateType {
	@Field()
	@IsString()
	name: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	secondName?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	lastName?: string;

	@Field()
	@IsBoolean()
	active: boolean;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	customerId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	partnerId?: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	email?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	phoneWork?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	showInListManager?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	showInMonitor?: boolean;

	@Field(() => [UserExtInput], { nullable: true })
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => UserExtInput)
	userExts?: UserExtInput[];
}
