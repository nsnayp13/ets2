import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * Contact Phone Output - GraphQL модель телефона контакта
 *
 * @description Output модель для GraphQL API. Содержит только простые данные.
 */
@ObjectType()
export class ContactPhoneOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	phoneNumber?: string | null;

	@Field(() => String, { nullable: true })
	ext?: string | null;
}
