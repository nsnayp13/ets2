import { EntityRepository } from '@mikro-orm/postgresql';
import { AvitoLocationsEntity } from './avito-locations.entity';

export class AvitoLocationsRepository extends EntityRepository<AvitoLocationsEntity> {}
