import { Field, ObjectType } from '@nestjs/graphql';
import { LoyaltyReportStatInterface } from '@ets/service';
import { StatObjectDto } from '../../reports/dto/stat-object.dto';
import { StatRealIdsObjectDto } from '../../reports/dto/stat-real-ids-object.dto';

@ObjectType()
export class LoyaltyReportStatDto implements LoyaltyReportStatInterface {
	@Field(() => String)
	id: string;

	@Field(() => String)
	loayltyProductId: string;

	@Field(() => Number)
	department_id: number;

	@Field(() => Number)
	rest: number;

	@Field(() => Number)
	qtyReserve: number;

	@Field(() => Number)
	qtyTransit: number;

	@Field(() => Number)
	qtyReserveTransit: number;

	@Field(() => String)
	name: string;

	@Field(() => String)
	param: string;

	@Field(() => StatObjectDto)
	stat: StatObjectDto;

	@Field(() => StatRealIdsObjectDto)
	statRealIds: StatRealIdsObjectDto;

	@Field(() => String)
	article: string;

	@Field(() => String)
	brand: string;

	@Field(() => Boolean)
	selfmade: boolean;

	@Field(() => Boolean)
	enabled: boolean;

	@Field(() => Number)
	price: number;

	@Field(() => Number, { nullable: true })
	priceWirksam?: number;
}
