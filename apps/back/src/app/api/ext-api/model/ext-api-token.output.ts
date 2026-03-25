import { Field, ObjectType } from '@nestjs/graphql';

/** Пара access/secret для внешнего REST API (cstmr.token, isApi) */
@ObjectType()
export class ExtApiTokenOutput {
	@Field()
	access!: string;

	@Field()
	secret!: string;
}
