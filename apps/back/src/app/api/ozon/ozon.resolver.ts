import { Query, Resolver, Args, ID, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import {
	BonusPersonRepository,
	BonusPersonService,
	BonusPersonBrandRateEntity,
	BonusPersonDepartmentEntity,
	BrandEntity,
	DepartmentEntity,
	ContactEntity,
	ContactPhoneEntity,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { Collection } from '@mikro-orm/core';
import { OzonOutput } from './model/ozon.output';
import { OzonFilterInput } from './model/ozon-filter.input';
import { OzonCreateInput } from './model/ozon-create.input';
import { OzonUpdateInput } from './model/ozon-update.input';
import { OzonOutputMapper } from './mappers/ozon-output.mapper';
import { OzonBrandRateOutput } from './model/ozon-brand-rate.output';
import { OzonBrandRateCreateInput } from './model/ozon-brand-rate-create.input';
import { OzonBrandRateUpdateInput } from './model/ozon-brand-rate-update.input';
import { OzonBrandRateOutputMapper } from './mappers/ozon-brand-rate-output.mapper';
import { OzonDepartmentOutput } from './model/ozon-department.output';
import { OzonDepartmentCreateInput } from './model/ozon-department-create.input';
import { OzonDepartmentOutputMapper } from './mappers/ozon-department-output.mapper';
import { ContactOutput } from '../contact/model/contact.output';
import { ContactOutputMapper } from '../contact/mappers/contact-output.mapper';
import { ContactPhoneOutput } from '../contact/model/contact-phone.output';
import { ContactPhoneOutputMapper } from '../contact/mappers/contact-phone-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException } from '@nestjs/common';
import { OzonBrandRateDataLoader } from './loaders/ozon-brand-rate.loader';
import { OzonDepartmentDataLoader } from './loaders/ozon-department.loader';
import { ContactPhonesDataLoader } from '../contact/loaders/contact-phones.loader';

@Resolver(() => OzonOutput)
@UseGuards(AuthGuard)
export class OzonResolver {
	constructor(
		private readonly bonusPersonRepository: BonusPersonRepository,
		private readonly bonusPersonService: BonusPersonService,
		private readonly ozonOutputMapper: OzonOutputMapper,
		private readonly ozonBrandRateOutputMapper: OzonBrandRateOutputMapper,
		private readonly ozonDepartmentOutputMapper: OzonDepartmentOutputMapper,
		private readonly contactOutputMapper: ContactOutputMapper,
		private readonly contactPhoneOutputMapper: ContactPhoneOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly ozonBrandRateDataLoader: OzonBrandRateDataLoader,
		private readonly ozonDepartmentDataLoader: OzonDepartmentDataLoader,
		private readonly contactPhonesDataLoader: ContactPhonesDataLoader,
		private readonly em: EntityManager,
	) {}

	@Query(() => [OzonOutput], {
		name: 'ozons',
		description: 'Получение списка бонусных лиц (Ozon) с фильтрацией',
	})
	async ozons(
		@Args('filter', { type: () => OzonFilterInput, nullable: true })
		filter?: OzonFilterInput,
	): Promise<OzonOutput[]> {
		const entities = await this.bonusPersonRepository.filter(filter || {});
		// Популируем связи для mapper'а (contactPerson и phone нужны для ID)
		if (entities.length > 0) {
			await this.em.populate(entities, ['contactPerson', 'phone']);
		}
		return entities.map(entity => this.ozonOutputMapper.entityToOutput(entity));
	}

	@Query(() => OzonOutput, { nullable: true })
	async ozon(@Args('id', { type: () => ID }) id: string): Promise<OzonOutput | null> {
		return (await this.ozons({ ids: [id] }))[0] || null;
	}

	@Mutation(() => OzonOutput)
	async createOzon(@Args('input') input: OzonCreateInput): Promise<OzonOutput> {
		const entity = await this.bonusPersonService.create(input);
		return this.ozonOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => OzonOutput)
	async updateOzon(@Args('input') input: OzonUpdateInput): Promise<OzonOutput> {
		const entity = await this.bonusPersonService.update(input.id, input);
		return this.ozonOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => Boolean)
	async deleteOzon(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
		return this.bonusPersonService.delete(id);
	}

	@ResolveField(() => [OzonBrandRateOutput], { nullable: true })
	async brandRates(@Parent() ozon: OzonOutput): Promise<OzonBrandRateOutput[]> {
		const brandRateEntities = await this.ozonBrandRateDataLoader
			.brandRatesByBonusPerson()
			.load(ozon.id);
		// Передаем bonusPersonId из ключа, чтобы избежать запроса к БД через Reference
		return brandRateEntities.map(entity =>
			this.ozonBrandRateOutputMapper.entityToOutput(entity, ozon.id),
		);
	}

	@ResolveField(() => [OzonDepartmentOutput], { nullable: true })
	async departments(@Parent() ozon: OzonOutput): Promise<OzonDepartmentOutput[]> {
		const departmentEntities = await this.ozonDepartmentDataLoader
			.departmentsByBonusPerson()
			.load(ozon.id);
		// Передаем bonusPersonId из ключа, чтобы избежать запроса к БД через Reference
		return departmentEntities.map(entity =>
			this.ozonDepartmentOutputMapper.entityToOutput(entity, ozon.id),
		);
	}

	@ResolveField(() => ContactOutput, { nullable: true })
	async contactPerson(@Parent() ozon: OzonOutput): Promise<ContactOutput | null> {
		const contactPersonId = ozon.contactPersonId;
		if (!contactPersonId) {
			return null;
		}
		const contactEntity = await this.fkDataLoader.create(ContactEntity).load(contactPersonId);
		if (!contactEntity) {
			return null;
		}
		// Загружаем телефоны через DataLoader для батчинга
		const phones = await this.contactPhonesDataLoader
			.phonesByContactPerson()
			.load(contactPersonId);
		// Присваиваем телефоны контакту как Collection для mapper'а
		contactEntity.phones = new Collection<ContactPhoneEntity>(contactEntity, phones);
		return this.contactOutputMapper.entityToOutput(contactEntity);
	}

	@ResolveField(() => ContactPhoneOutput, { nullable: true })
	async phone(@Parent() ozon: OzonOutput): Promise<ContactPhoneOutput | null> {
		const phoneId = ozon.phoneId;
		if (!phoneId) {
			return null;
		}
		const phoneEntity = await this.fkDataLoader.create(ContactPhoneEntity).load(phoneId);
		return phoneEntity ? this.contactPhoneOutputMapper.entityToOutput(phoneEntity) : null;
	}

	@Mutation(() => OzonBrandRateOutput)
	async createOzonBrandRate(
		@Args('input') input: OzonBrandRateCreateInput,
	): Promise<OzonBrandRateOutput> {
		const bonusPerson = await this.bonusPersonRepository.findOne(input.bonusPersonId);
		if (!bonusPerson) {
			throw new NotFoundException(`BonusPerson with ID ${input.bonusPersonId} not found`);
		}

		const brand = await this.em.findOne(BrandEntity, input.brandId);
		if (!brand) {
			throw new NotFoundException(`Brand with ID ${input.brandId} not found`);
		}

		const brandRate = this.em.create(BonusPersonBrandRateEntity, {
			bonusPerson,
			brand,
			rate: input.rate,
		});

		await this.em.persistAndFlush(brandRate);
		await this.em.populate(brandRate, ['bonusPerson', 'brand']);

		return this.ozonBrandRateOutputMapper.entityToOutput(brandRate);
	}

	@Mutation(() => OzonBrandRateOutput)
	async updateOzonBrandRate(
		@Args('input') input: OzonBrandRateUpdateInput,
	): Promise<OzonBrandRateOutput> {
		const brandRate = await this.em.findOne(BonusPersonBrandRateEntity, input.id);
		if (!brandRate) {
			throw new NotFoundException(`BrandRate with ID ${input.id} not found`);
		}

		if (input.rate !== undefined) {
			brandRate.rate = input.rate;
		}

		await this.em.persistAndFlush(brandRate);
		await this.em.populate(brandRate, ['bonusPerson', 'brand']);

		return this.ozonBrandRateOutputMapper.entityToOutput(brandRate);
	}

	@Mutation(() => Boolean)
	async deleteOzonBrandRate(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
		const brandRate = await this.em.findOne(BonusPersonBrandRateEntity, id);
		if (!brandRate) {
			throw new NotFoundException(`BrandRate with ID ${id} not found`);
		}

		await this.em.removeAndFlush(brandRate);
		return true;
	}

	@Mutation(() => OzonDepartmentOutput)
	async createOzonDepartment(
		@Args('input') input: OzonDepartmentCreateInput,
	): Promise<OzonDepartmentOutput> {
		const bonusPerson = await this.bonusPersonRepository.findOne(input.bonusPersonId);
		if (!bonusPerson) {
			throw new NotFoundException(`BonusPerson with ID ${input.bonusPersonId} not found`);
		}

		const department = await this.em.findOne(DepartmentEntity, input.departmentId);
		if (!department) {
			throw new NotFoundException(`Department with ID ${input.departmentId} not found`);
		}

		const ozonDepartment = this.em.create(BonusPersonDepartmentEntity, {
			bonusPerson,
			department,
		});

		await this.em.persistAndFlush(ozonDepartment);
		await this.em.populate(ozonDepartment, ['bonusPerson', 'department']);

		return this.ozonDepartmentOutputMapper.entityToOutput(ozonDepartment);
	}

	@Mutation(() => Boolean)
	async deleteOzonDepartment(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
		const ozonDepartment = await this.em.findOne(BonusPersonDepartmentEntity, id);
		if (!ozonDepartment) {
			throw new NotFoundException(`OzonDepartment with ID ${id} not found`);
		}

		await this.em.removeAndFlush(ozonDepartment);
		return true;
	}
}
