import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * Contractor Type Output - GraphQL модель типа контрагента
 *
 * @description Output модель для типа контрагента (юрлицо или ИП).
 * Используется в ContractorOutput для отображения типа контрагента.
 */
@ObjectType()
export class ContractorTypeOutput {
	@Field(() => Int)
	id: number;
}
