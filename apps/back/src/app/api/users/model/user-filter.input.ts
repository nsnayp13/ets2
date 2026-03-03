import { UserFilterType, UserID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsBoolean, IsArray } from 'class-validator';

@InputType()
export class UserFilterInput implements UserFilterType {
	@Field(() => Boolean, { nullable: true, description: 'Filter by active status' })
	@IsOptional()
	@IsBoolean()
	active?: boolean;

	@Field(() => Boolean, { nullable: true, description: 'Filter by fake status' })
	@IsOptional()
	@IsBoolean()
	isFake?: boolean;

	@Field(() => [Int], { nullable: true, description: 'Filter by user IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: UserID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by department IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by section IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	sectionsIds?: number[];

	@Field(() => Boolean, { nullable: true, description: 'Filter by show in contacts status' })
	@IsOptional()
	@IsBoolean()
	showInContacts?: boolean;

	@Field(() => [Int], { nullable: true, description: 'Filter by role IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	roleIds?: number[];

	@Field(() => Boolean, {
		nullable: true,
		description: 'Filter by head status: true — only heads (section.userHead), false — only non-heads, null — do not filter',
	})
	@IsOptional()
	@IsBoolean()
	isHead?: boolean | null;
}
