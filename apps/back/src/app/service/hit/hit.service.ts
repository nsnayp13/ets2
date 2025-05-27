import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { HitEntity } from './hit.entity';
import { HitQb } from './hit.qb';

@Injectable()
export class HitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(HitEntity) private hitRepo: EntityRepository<HitEntity>,
		private hitQb: HitQb,
	) {}

	getRepo(): EntityRepository<HitEntity> {
		return this.hitRepo;
	}

	createQb(): HitQb {
		return this.hitQb.create();
	}
}
