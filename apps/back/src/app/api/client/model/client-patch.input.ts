import { Field, Int, InputType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { ClientPatchType, ClientID } from '@ets/service';
import { IsInt, IsOptional, IsNumber, IsArray, IsString, IsBoolean } from 'class-validator';

@InputType()
export class ClientPatchInput implements ClientPatchType {
	@Field(() => Int)
	@IsInt()
	id: ClientID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	companyId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	responsibleId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	potential?: number | null;

	@Field(() => GraphQLJSON, { nullable: true })
	@IsOptional()
	info?: unknown;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	typeServiceIds?: number[];

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	statusId?: number | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	statusBrakComment?: string | null;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	completless?: boolean | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	description?: string | null;
}
