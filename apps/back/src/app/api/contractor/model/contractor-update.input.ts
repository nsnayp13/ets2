import { Field, InputType, Int } from '@nestjs/graphql';
import { ContractorUpdateType } from '@ets/service';
import { IsString, IsInt, IsOptional, Length } from 'class-validator';

@InputType()
export class ContractorUpdateInput implements ContractorUpdateType {
	@Field(() => Int)
	@IsInt()
	id: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 255)
	title?: string | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	typeId?: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 20)
	inn?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 30)
	kpp?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 100)
	uid1c?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 255)
	firstName?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 255)
	secondName?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Length(0, 255)
	lastName?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	fullName?: string | null;

	@Field({ nullable: true, description: 'Адрес контрагента' })
	@IsOptional()
	@IsString()
	@Length(0, 255)
	address?: string | null;
}
