import { ObjectType, Field, Int } from '@nestjs/graphql';
import { ClientListModel } from '../client/client.model';

@ObjectType()
export class CompanyListModel {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	name?: string;

	@Field(() => [ClientListModel], { nullable: true })
	clients?: ClientListModel[];
}
