import { Field, InputType, Int } from '@nestjs/graphql';
import { IsString, IsInt, IsOptional } from 'class-validator';

@InputType()
export class UserExtInput {
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	id?: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	ext: string;

	@Field(() => Int)
	@IsInt()
	providerId: number;
}
