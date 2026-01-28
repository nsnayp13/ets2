import { ObjectType, Field, Int } from '@nestjs/graphql';
import { ContactPhoneOutput } from './contact-phone.output';
import { ClientOutput } from '../../client/model/client.output';

/**
 * Contact Output - GraphQL модель контакта
 *
 * @description Output модель для GraphQL API. Содержит простые данные и телефоны контакта.
 */
@ObjectType()
export class ContactOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	name?: string | null;

	@Field(() => String, { nullable: true })
	secondName?: string | null;

	@Field(() => String, { nullable: true })
	lastName?: string | null;

	@Field(() => String, { nullable: true })
	position?: string | null;

	@Field(() => Boolean)
	enabled: boolean;

	@Field(() => [ContactPhoneOutput], { nullable: true })
	phones?: ContactPhoneOutput[] | null;

	@Field(() => ClientOutput, { nullable: true })
	client?: ClientOutput | null;
}
