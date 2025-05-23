import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { HitEntity } from './hit.entity';

@Injectable()
export class HitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(HitEntity) private hitRepo: EntityRepository<HitEntity>,
	) {}

	getRepo() {
		return this.hitRepo;
	}
}
