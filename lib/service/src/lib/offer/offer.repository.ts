import { EntityRepository } from '@mikro-orm/postgresql';
import { OfferEntity } from './offer.entity';

export class OfferRepository extends EntityRepository<OfferEntity> {
	// Здесь можно добавить кастомные методы для работы с OfferEntity
}
