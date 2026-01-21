import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { BonusPersonRepository } from './bonus-person.repository';
import { BonusPersonEntity } from './bonus-person.entity';
import { BonusPersonCreateType, BonusPersonUpdateType, BonusPersonID } from './bonus-person.types';
import { ContactEntity } from '../entity/contact.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { BonusPersonBrandRateEntity } from './bonus-person-brand-rate.entity';
import { BonusPersonDepartmentEntity } from './bonus-person-department.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { DepartmentEntity } from '../department/department.entity';

@Injectable()
export class BonusPersonService {
	constructor(
		private readonly bonusPersonRepo: BonusPersonRepository,
		private readonly em: EntityManager,
	) {}

	async create(dto: BonusPersonCreateType): Promise<BonusPersonEntity> {
		const contactPerson = await this.em.findOne(ContactEntity, dto.contactPersonId);
		if (!contactPerson) {
			throw new NotFoundException(`Contact with ID ${dto.contactPersonId} not found`);
		}

		const phone = await this.em.findOne(ContactPhoneEntity, dto.phoneId);
		if (!phone) {
			throw new NotFoundException(`Phone with ID ${dto.phoneId} not found`);
		}

		const bonusPerson = this.bonusPersonRepo.create({
			contactPerson,
			phone,
			approved: dto.approved ?? false,
		});

		await this.em.persist(bonusPerson);

		// Создаем связанные brandRates, если они переданы
		if (dto.brandRates && dto.brandRates.length > 0) {
			for (const brandRateInput of dto.brandRates) {
				const brand = await this.em.findOne(BrandEntity, brandRateInput.brandId);
				if (!brand) {
					throw new NotFoundException(
						`Brand with ID ${brandRateInput.brandId} not found`,
					);
				}

				const brandRate = this.em.create(BonusPersonBrandRateEntity, {
					bonusPerson,
					brand,
					rate: brandRateInput.rate,
				});
				await this.em.persist(brandRate);
			}
		}

		// Создаем связанные departments, если они переданы
		if (dto.departments && dto.departments.length > 0) {
			for (const departmentInput of dto.departments) {
				const department = await this.em.findOne(
					DepartmentEntity,
					departmentInput.departmentId,
				);
				if (!department) {
					throw new NotFoundException(
						`Department with ID ${departmentInput.departmentId} not found`,
					);
				}

				const ozonDepartment = this.em.create(BonusPersonDepartmentEntity, {
					bonusPerson,
					department,
				});
				await this.em.persist(ozonDepartment);
			}
		}

		// Сохраняем все изменения одним flush
		await this.em.flush();
		return bonusPerson;
	}

	async update(id: BonusPersonID, dto: BonusPersonUpdateType): Promise<BonusPersonEntity> {
		const bonusPerson = await this.bonusPersonRepo.findOne(id);
		if (!bonusPerson) {
			throw new NotFoundException(`BonusPerson with ID ${id} not found`);
		}

		if (dto.contactPersonId !== undefined) {
			const contactPerson = await this.em.findOne(ContactEntity, dto.contactPersonId);
			if (!contactPerson) {
				throw new NotFoundException(`Contact with ID ${dto.contactPersonId} not found`);
			}
			bonusPerson.contactPerson = contactPerson;
		}

		if (dto.phoneId !== undefined) {
			const phone = await this.em.findOne(ContactPhoneEntity, dto.phoneId);
			if (!phone) {
				throw new NotFoundException(`Phone with ID ${dto.phoneId} not found`);
			}
			bonusPerson.phone = phone;
		}

		if (dto.approved !== undefined) {
			bonusPerson.approved = dto.approved;
		}

		await this.em.persistAndFlush(bonusPerson);
		return bonusPerson;
	}

	async delete(id: BonusPersonID): Promise<boolean> {
		const bonusPerson = await this.bonusPersonRepo.findOne(id);
		if (!bonusPerson) {
			throw new NotFoundException(`BonusPerson with ID ${id} not found`);
		}

		await this.em.removeAndFlush(bonusPerson);
		return true;
	}
}
