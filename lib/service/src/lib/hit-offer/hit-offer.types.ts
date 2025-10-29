import { IDNumber } from '../base-types';
import { HitID } from '../hit/hit.types';

export type HitOfferID = IDNumber;

/**
 * Тип для фильтрации HitOffer
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type HitOfferFilterType = {
	ids?: HitOfferID[];
	hitIds?: HitID[];
	offerIds?: number[];
};
