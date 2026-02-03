import {
	EntityRepository,
	EntityManager,
	UniqueConstraintViolationException,
} from '@mikro-orm/postgresql';
import { ContractorEntity } from '../../entity/contractor.entity';
import { AccountEntity } from '../../account/account.entity';
import { CompanyEntity } from '../../entity/company.entity';
import { ContractorCreateType } from './contractor.types';
import { ContractorTypeEntity } from '../../entity/contractor-type.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

export class ContractorRepository extends EntityRepository<ContractorEntity> {
	/**
	 * Создает нового контрагента в БД
	 *
	 * @param em - EntityManager для работы с БД
	 * @param input - Данные для создания контрагента
	 * @returns Promise<ContractorEntity> - Созданный контрагент
	 */
	async createContractor(
		em: EntityManager,
		input: ContractorCreateType,
	): Promise<ContractorEntity> {
		const contractor = new ContractorEntity();

		contractor.title = input.title ?? null;
		contractor.inn = input.inn ?? null;
		contractor.kpp = input.kpp ?? null;
		// code1c не устанавливаем - поле deprecated и nullable
		contractor.uid1c = input.uid1c ?? null;
		contractor.firstName = input.firstName ?? null;
		contractor.secondName = input.secondName ?? null;
		contractor.lastName = input.lastName ?? null;
		contractor.fullName = input.fullName ?? null;
		contractor.address = input.address ?? null;

		// Загружаем тип контрагента если передан typeId
		if (input.typeId) {
			const type = await em.findOne(ContractorTypeEntity, { id: input.typeId });
			if (!type) {
				throw new NotFoundException(`ContractorType with id ${input.typeId} not found`);
			}
			contractor.type = type;
		} else {
			// Если тип не передан, используем дефолтный тип (1 - Юридическое лицо)
			const defaultType = await em.findOne(ContractorTypeEntity, { id: 1 });
			if (!defaultType) {
				throw new NotFoundException('Default ContractorType with id 1 not found');
			}
			contractor.type = defaultType;
		}

		await em.persistAndFlush(contractor);

		return contractor;
	}

	/**
	 * Обновляет uid1c у контрагента после создания в 1С
	 *
	 * @param em - EntityManager для работы с БД
	 * @param contractorId - ID контрагента
	 * @param uid1c - Ref_Key из 1С
	 * @returns Promise<ContractorEntity> - Обновленный контрагент
	 */
	async updateUid1c(
		em: EntityManager,
		contractorId: number,
		uid1c: string,
	): Promise<ContractorEntity> {
		const contractor = await this.findOne({ id: contractorId });
		if (!contractor) {
			throw new NotFoundException(`Contractor with id ${contractorId} not found`);
		}

		contractor.uid1c = uid1c;
		try {
			await em.persistAndFlush(contractor);
		} catch (error) {
			// Обрабатываем ошибки БД при обновлении
			if (error instanceof UniqueConstraintViolationException) {
				throw new BadRequestException(
					`Ошибка уникальности при обновлении uid1c контрагента ${contractorId}: ${error.message}`,
				);
			}
			const errorMessage = error instanceof Error ? error.message : String(error);
			throw new BadRequestException(
				`Ошибка при обновлении uid1c контрагента ${contractorId}: ${errorMessage}`,
			);
		}

		return contractor;
	}

	async findByAccount(account: AccountEntity): Promise<ContractorEntity[]> {
		return this.find({ clientContractors: { client: { clientAccounts: { account } } } });
	}

	async findByCompany(company: CompanyEntity): Promise<ContractorEntity[]> {
		return this.find({ clientContractors: { client: { company } } });
	}

	async findByDefaultForAccount(account: AccountEntity): Promise<ContractorEntity> {
		return this.findOne({ accounts: account });
	}

	/**
	 * Поиск контрагентов по ИНН, названию или полному имени
	 *
	 * @param searchQuery - Поисковый запрос (ИНН, название или полное имя)
	 * @param limit - Лимит количества результатов
	 * @returns Массив найденных контрагентов
	 */
	async searchByInnAndTitle(searchQuery: string, limit?: number): Promise<ContractorEntity[]> {
		if (!searchQuery || searchQuery.trim().length === 0) {
			return [];
		}

		const query = searchQuery.trim();
		const options: any = {};
		if (limit) {
			options.limit = limit;
		}

		return this.find(
			{
				$or: [
					{ inn: { $ilike: `%${query}%` } },
					{ title: { $ilike: `%${query}%` } },
					{ fullName: { $ilike: `%${query}%` } },
				],
			},
			options,
		);
	}
}
