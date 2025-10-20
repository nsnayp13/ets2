import { Field, InputType } from '@nestjs/graphql';
import { IsArray, IsDate, IsOptional, IsNumber } from 'class-validator';
import { ClientStatFilterInterface } from '@ets/service';
import { Transform } from 'class-transformer';

@InputType()
export class ClientStatFilterInput implements ClientStatFilterInterface {
	@Field(() => [Number], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field(() => [String], { nullable: true })
	@IsOptional()
	@IsArray()
	@Transform(({ value }) =>
		Array.isArray(value) ? [new Date(value[0]), new Date(value[1])] : value,
	)
	@IsDate({ each: true })
	period?: [Date, Date];
}
