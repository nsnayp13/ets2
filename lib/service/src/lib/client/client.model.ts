import { ObjectType, Field, Int } from '@nestjs/graphql';
import { CompanyListModel } from '../company/company.model';

@ObjectType()
export class ClientListModel {
	@Field(() => Int)
	id: number;

	@Field(() => Int, { nullable: true })
	potential?: number | null;

	@Field(() => CompanyListModel, { nullable: true })
	company?: CompanyListModel;
}
