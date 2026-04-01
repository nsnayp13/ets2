import { Field, InputType, Int } from '@nestjs/graphql';
import { ContractorCreateType } from '@ets/service';
import { IsString, IsInt, IsOptional, Length } from 'class-validator';

/**
 * Contractor Create Input - GraphQL InputType для создания контрагента
 *
 * @description Input модель для мутации создания контрагента.
 * Имплементирует ContractorCreateType из lib/service для type-safety.
 * Все поля опциональны.
 */
@InputType()
export class ContractorCreateInput implements ContractorCreateType {
	@Field(() => Int, { nullable: true, description: 'ID клиента для первичной привязки контрагента' })
	@IsOptional()
	@IsInt()
	clientId?: number;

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

	@Field({ nullable: true, description: 'Адрес (передаётся в 1С при создании через SOAP)' })
	@IsOptional()
	@IsString()
	@Length(0, 255)
	address?: string | null;
}
