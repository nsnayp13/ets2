import { EntityRepository } from '@mikro-orm/postgresql';
import { HitOffer } from './hit-offer.entity';

export class HitOfferRepository extends EntityRepository<HitOffer> {}
