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

	getRepo() {
		return this.departmentRepository;
	}

	async findOne(id: number): Promise<PartnerEntity> {
		return this.departmentRepository.findOne(id);
	}

	async findAll(): Promise<PartnerEntity[]> {
		return this.departmentRepository.findAll();
	}

	async delete(id: number): Promise<boolean> {
		const partner = await this.departmentRepository.findOne(id);
		if (!partner) {
			throw new Error('Partner not found');
		}
		await this.departmentRepository.nativeDelete(partner);
		return true;
	}
}
