import { Field, Int, InputType } from '@nestjs/graphql';
import { UserUpdateType } from '@ets/service';
import { BigIntScalar } from '../../../scalars/bigint.scalar';
import { UserExtInput } from './user-ext.input';
import {
	IsString,
	IsInt,
	IsBoolean,
	IsOptional,
	ValidateNested,
	IsArray,
	IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class UserUpdateInput implements UserUpdateType {
	@Field(() => Int)
	@IsInt()
	id: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name1c?: string;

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

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	sectionId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	accountId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	departmentId?: number;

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
	@IsString()
	position?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	showInListManager?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	showInMonitor?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	showInContacts?: boolean;

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	isFake?: boolean;

	@Field(() => [UserExtInput], { nullable: true })
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => UserExtInput)
	userExts?: UserExtInput[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	roles?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	accessDepartments?: number[];

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	photoFileId?: number | null;

	@Field(() => [BigIntScalar], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	phonesLinked?: number[] | null;
}
