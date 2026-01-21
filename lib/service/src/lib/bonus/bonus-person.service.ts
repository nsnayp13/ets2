import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { BonusPersonRepository } from './bonus-person.repository';
import { BonusPersonEntity } from './bonus-person.entity';
import {
	BonusPersonCreateType,
	BonusPersonUpdateType,
	BonusPersonID,
	BonusPersonBrandRateUpdateType,
	BonusPersonDepartmentUpdateType,
} from './bonus-person.types';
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
		if (dto.departmentIds && dto.departmentIds.length > 0) {
			for (const departmentId of dto.departmentIds) {
				const department = await this.em.findOne(DepartmentEntity, departmentId);
				if (!department) {
					throw new NotFoundException(`Department with ID ${departmentId} not found`);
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

		// Обновление brandRates
		if (dto.brandRates !== undefined) {
			// Получаем все существующие brandRates
			const existingBrandRates = await this.em.find(BonusPersonBrandRateEntity, {
				bonusPerson: { id },
			});
			const existingBrandRatesMap = new Map(existingBrandRates.map(br => [br.id, br]));

			// Собираем ID brandRates, которые нужно обновить или создать
			const providedIds = new Set(
				dto.brandRates.filter(br => br.id !== undefined).map(br => br.id as string),
			);

			// Удаляем те, которых нет в новом списке
			for (const existingBrandRate of existingBrandRates) {
				if (!providedIds.has(existingBrandRate.id)) {
					await this.em.remove(existingBrandRate);
				}
			}

			// Обновляем существующие или создаем новые
			for (const brandRateInput of dto.brandRates) {
				const brand = await this.em.findOne(BrandEntity, brandRateInput.brandId);
				if (!brand) {
					throw new NotFoundException(
						`Brand with ID ${brandRateInput.brandId} not found`,
					);
				}

				if (brandRateInput.id && existingBrandRatesMap.has(brandRateInput.id)) {
					// Обновляем существующий
					const existingBrandRate = existingBrandRatesMap.get(brandRateInput.id);
					if (existingBrandRate) {
						existingBrandRate.brand = brand;
						existingBrandRate.rate = brandRateInput.rate;
						await this.em.persist(existingBrandRate);
					}
				} else {
					// Создаем новый
					const brandRate = this.em.create(BonusPersonBrandRateEntity, {
						bonusPerson,
						brand,
						rate: brandRateInput.rate,
					});
					await this.em.persist(brandRate);
				}
			}
		}

		// Обновление departments
		if (dto.departmentIds !== undefined) {
			// Удаляем старые связи
			const oldDepartments = await this.em.find(BonusPersonDepartmentEntity, {
				bonusPerson: { id },
			});
			if (oldDepartments.length > 0) {
				await this.em.removeAndFlush(oldDepartments);
			}

			// Создаем новые связи
			if (dto.departmentIds.length > 0) {
				for (const departmentId of dto.departmentIds) {
					const department = await this.em.findOne(DepartmentEntity, departmentId);
					if (!department) {
						throw new NotFoundException(`Department with ID ${departmentId} not found`);
					}

					const ozonDepartment = this.em.create(BonusPersonDepartmentEntity, {
						bonusPerson,
						department,
					});
					await this.em.persist(ozonDepartment);
				}
			}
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

	async updateBrandRate(
		dto: BonusPersonBrandRateUpdateType,
	): Promise<BonusPersonBrandRateEntity> {
		const brandRate = await this.em.findOne(BonusPersonBrandRateEntity, dto.id);
		if (!brandRate) {
			throw new NotFoundException(`BrandRate with ID ${dto.id} not found`);
		}

		if (dto.rate !== undefined) {
			brandRate.rate = dto.rate;
		}

		await this.em.persistAndFlush(brandRate);
		await this.em.populate(brandRate, ['bonusPerson', 'brand']);
		return brandRate;
	}

	async updateDepartment(
		dto: BonusPersonDepartmentUpdateType,
	): Promise<BonusPersonDepartmentEntity> {
		const ozonDepartment = await this.em.findOne(BonusPersonDepartmentEntity, dto.id);
		if (!ozonDepartment) {
			throw new NotFoundException(`OzonDepartment with ID ${dto.id} not found`);
		}

		if (dto.departmentId !== undefined) {
			const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
			if (!department) {
				throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
			}
			ozonDepartment.department = department;
		}

		await this.em.persistAndFlush(ozonDepartment);
		await this.em.populate(ozonDepartment, ['bonusPerson', 'department']);
		return ozonDepartment;
	}
}
