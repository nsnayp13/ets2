import { ClientPotentialQueryCreateType } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsDate, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * ClientPotentialQuery Create Input - GraphQL InputType для создания запроса
 *
 * @description Input модель для мутации создания запроса.
 * userId берется из контекста (@UserCtx()) и не передается клиентом.
 */
@InputType()
export class ClientPotentialQueryCreateInput
	implements Omit<ClientPotentialQueryCreateType, 'userId'>
{
	@Field(() => Int)
	@IsNumber()
	companyDepartmentId!: number;

	@Field(() => Int)
	@IsNumber()
	value!: number;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	accepted?: boolean | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	acceptedUserId?: number | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	@IsDate()
	@Type(() => Date)
	acceptedDate?: Date | null;
}
