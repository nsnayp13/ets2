import { ClientPotentialQueryUpdateType } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsDate, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * ClientPotentialQuery Update Input - GraphQL InputType для обновления запроса
 *
 * @description Input модель для мутации обновления запроса.
 */
@InputType()
export class ClientPotentialQueryUpdateInput
	implements Omit<ClientPotentialQueryUpdateType, 'userId'>
{
	@Field(() => Int)
	@IsNumber()
	id!: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	companyDepartmentId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	value?: number;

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
