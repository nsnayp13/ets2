import { InputType, Field, Int, ObjectType } from '@nestjs/graphql';
import {
	IsOptional,
	IsString,
	IsNumber,
	IsArray,
	ValidateNested,
	Matches,
	IsNotEmpty,
	IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CompanyWizardData } from '@ets/service';

@InputType('ContractorWizardInput')
@ObjectType('ContractorWizardOutput')
class ContractorWizardInput {
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	id?: number | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	title?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	inn?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	kpp?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	fullName?: string | null;

	@Field({ nullable: true, description: 'Адрес контрагента (передаётся в 1С при создании через SOAP)' })
	@IsOptional()
	@IsString()
	address?: string | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	typeId?: number | null;
}

@InputType('CompanyWizardCreateInput')
@ObjectType('CompanyWizardCreateOutput')
export class CompanyWizardCreateInput implements CompanyWizardData {
	// Шаг 1: Контакты
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	accountId?: number | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	email?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@Matches(/^7\d{10}$/, {
		message: 'Телефон должен состоять из 11 цифр и начинаться с 7',
	})
	phone?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	contactName?: string | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	sourceId?: number | null;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	openSite?: boolean | null;

	// Шаг 2: Тип клиента
	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	clientType?: string | null;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	typeServiceIds?: number[] | null;

	// Шаг 3: Данные клиента
	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	contractorFirstName?: string | null;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	contractorLastName?: string | null;

	@Field(() => ContractorWizardInput, { nullable: true })
	@IsOptional()
	@ValidateNested()
	@Type(() => ContractorWizardInput)
	selectedContractor?: ContractorWizardInput | null;

	// Шаг 4: Ответственный и отделы
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	responsibleId?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	departmentId?: number | null;

	// Название компании (обязательное поле)
	@Field()
	@IsNotEmpty({ message: 'Название компании обязательно для заполнения' })
	@IsString()
	companyName: string;
}
