import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CreateLeadInterface, UpdateLeadInterface } from './lead.interface';
import { LeadEntity } from './entities/lead.entity';
import { EntityRepository } from '@mikro-orm/postgresql';
import { UserEntity } from '../../user/user.entity';

@Injectable()
export class LeadService {
	constructor(
		@InjectRepository(LeadEntity)
		private readonly leadRepository: EntityRepository<LeadEntity>,
	) {}

	async create(dto: CreateLeadInterface): Promise<LeadEntity> {
		const user = await this.leadRepository
			.getEntityManager()
			.getRepository(UserEntity)
			.findOne(dto.userId);
		if (!user) {
			throw new NotFoundException(`User with ID ${dto.userId} not found`);
		}

		const lead = this.leadRepository.create({
			...dto,
			user, // Мапим userId в объект UserEntity
		});

		await this.leadRepository.getEntityManager().persistAndFlush(lead);
		return lead;
	}

	async findAll(): Promise<LeadEntity[]> {
		return this.leadRepository.findAll();
	}

	async findOne(id: number): Promise<LeadEntity | null> {
		return this.leadRepository.findOne(id);
	}

	async update(id: number, dto: UpdateLeadInterface): Promise<LeadEntity | null> {
		const lead = await this.findOne(id);
		if (!lead) return null;

		// Убираем userId из dto, так как это поле не должно обновляться напрямую
		this.leadRepository.assign(lead, dto);
		await this.leadRepository.getEntityManager().persistAndFlush(lead);
		return lead;
	}

	async remove(id: number): Promise<boolean> {
		const lead = await this.findOne(id);
		if (!lead) return false;
		await this.leadRepository.getEntityManager().removeAndFlush(lead);
		return true;
	}
}
