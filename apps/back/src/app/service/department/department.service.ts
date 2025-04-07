import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';

import { EntityRepository } from '@mikro-orm/postgresql';

import { PartnerEntity } from './partner.entity';

@Injectable()
export class DepartmentService {
	constructor(
		@InjectRepository(PartnerEntity)
		private readonly departmentRepository: EntityRepository<PartnerEntity>,
	) {}

	async findAll(): Promise<PartnerEntity[]> {
		return this.departmentRepository.findAll();
	}
}
