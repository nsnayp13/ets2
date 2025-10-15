import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsBoolean, IsOptional } from 'class-validator';

@InputType()
export class UserTableFilterFilterInput {
	@Field({ nullable: true })
	@IsString()
	@IsOptional()
	tableName?: string;

	@Field({ nullable: true })
	@IsBoolean()
	@IsOptional()
	shared?: boolean;
}
