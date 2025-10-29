import { HitID, HitOfferFilterType, HitOfferID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray } from 'class-validator';

/**
 * HitOffer Filter Input
 *
 * @description GraphQL InputType для фильтрации HitOffer.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует HitOfferFilterType из lib/service.
 */
@InputType()
export class HitOfferFilterInput implements HitOfferFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by HitOffer IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: HitOfferID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Hit IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	hitIds?: HitID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Offer IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	offerIds?: number[];
}
