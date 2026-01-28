import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CompanyRepository } from './company.repository';
import { CompanyEntity } from '../entity/company.entity';
import { CompanyUpdateType, CompanyID } from './company.interface';
import { CompanyWizardService } from './company-wizard/company-wizard.service';

@Injectable()
export class CompanyService {
	constructor(
		private readonly em: EntityManager,
		private readonly companyRepo: CompanyRepository,
		private readonly companyWizardService: CompanyWizardService,
	) {}

	/**
	 * Частичное обновление компании
	 *
	 * @param id - ID компании
	 * @param dto - Данные для обновления
	 * @returns Promise<CompanyEntity> - Обновленная сущность компании
	 */
	async patch(id: CompanyID, dto: CompanyUpdateType): Promise<CompanyEntity> {
		const company = await this.companyRepo.findOne(id);

		if (!company) {
			throw new NotFoundException(`Company with id ${id} not found`);
		}

		// Обновляем только переданные поля
		if (dto.name !== undefined) {
			company.name = dto.name;
		}
		if (dto.code1c !== undefined) {
			company.code1c = dto.code1c;
		}
		if (dto.active !== undefined) {
			company.active = dto.active;
		}

		await this.em.persistAndFlush(company);
		return company;
	}
}
