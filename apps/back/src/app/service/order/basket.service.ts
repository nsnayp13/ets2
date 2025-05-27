import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { BasketEntity } from './basket.entity';

@Injectable()
export class BasketService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(BasketEntity) private basketRepo: EntityRepository<BasketEntity>,
		private readonly orm: MikroORM,
	) {}

	getRepo() {
		return this.basketRepo;
	}

	createQb() {
		return this.em.createQueryBuilder(BasketEntity);
	}

	async findAll(): Promise<BasketEntity[]> {
		return this.basketRepo.findAll();
	}
}
