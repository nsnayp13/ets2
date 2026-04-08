import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/core';
import { InjectRepository } from '@mikro-orm/nestjs';
import { PriceListEntity } from './price-list.entity';
import {
	PriceListCreateType,
	PriceListFields,
	PriceListID,
	PriceListUpdateType,
} from './pricelist.interface';
import { DepartmentEntity } from '../department/department.entity';
import { PriceTypeEntity } from '../testEntity/price-type.entity';
import { MultiplicitySaleTemplateEntity } from '../testEntity/multiplicity-sale-template.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { PricelistOdataService } from '../odata/pricelist-odata.service';
import { CoreConfig, Environments } from '@ets/config';
import { DepartmentRepository } from '../department/department.repository';
import {
	AutoLoadEmailMatchType,
	AutoLoadEmailRule,
	AutoLoadEmailSettings,
} from './pricelist.interface';

const AUTO_LOAD_EMAIL_MATCH_TYPES: AutoLoadEmailMatchType[] = [
	'contains',
	'startsWith',
	'endsWith',
	'regex',
];

@Injectable()
export class PriceListService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(PriceListEntity)
		private readonly priceListRepository: EntityRepository<PriceListEntity>,
		private readonly departmentRepository: DepartmentRepository,
		@InjectRepository(PriceTypeEntity)
		private readonly priceTypeRepository: EntityRepository<PriceTypeEntity>,
		@InjectRepository(MultiplicitySaleTemplateEntity)
		private readonly multiplicitySaleTemplateRepository: EntityRepository<MultiplicitySaleTemplateEntity>,
		private readonly pricelistOdataService: PricelistOdataService,
		private readonly coreConfig: CoreConfig,
	) {}

	private normalizeAutoLoadEmailRule(rule: AutoLoadEmailRule | null | undefined) {
		if (!rule || typeof rule !== 'object') return null;
		if (!AUTO_LOAD_EMAIL_MATCH_TYPES.includes(rule.type)) return null;

		const value = typeof rule.value === 'string' ? rule.value.trim() : '';
		if (!value) return null;

		return {
			type: rule.type,
			value,
		} satisfies AutoLoadEmailRule;
	}

	private normalizeAutoLoadEmailSettings(
		settings: AutoLoadEmailSettings | null | undefined,
	): AutoLoadEmailSettings | null {
		if (!settings || typeof settings !== 'object') return null;

		const normalized = {
			title: this.normalizeAutoLoadEmailRule(settings.title),
			fileName: this.normalizeAutoLoadEmailRule(settings.fileName),
		} satisfies AutoLoadEmailSettings;

		return normalized.title || normalized.fileName ? normalized : null;
	}

	async createPricelist(dto: PriceListCreateType): Promise<PriceListFields> {
		// Получаем партнера
		const department = await this.departmentRepository.findOne({ id: dto.departmentId });
		if (!department) {
			throw new Error(`Партнер с id ${dto.departmentId} не найден`);
		}

		// Получаем тип цены
		const priceType = await this.priceTypeRepository.findOne({ id: dto.typeId });
		if (!priceType) {
			throw new Error(`Тип цены с id ${dto.type} не найден`);
		}

		const multiplicitySaleTemplateIdOnCreate = 1;
		const multiplicitySaleTemplate = await this.multiplicitySaleTemplateRepository.findOne({
			id: multiplicitySaleTemplateIdOnCreate,
		});
		if (!multiplicitySaleTemplate) {
			throw new Error(
				`Шаблон кратности продаж с id ${multiplicitySaleTemplateIdOnCreate} не найден`,
			);
		}

		// Получаем контрагента, если передан contractorId
		let contractor: ContractorEntity | null = null;
		if (dto.contractorId !== undefined && dto.contractorId !== null) {
			contractor = await this.em.findOne(ContractorEntity, { id: dto.contractorId });
			if (!contractor) {
				throw new Error(`Контрагент с id ${dto.contractorId} не найден`);
			}
		}

		// Создаем прайс-лист
		const priceList = this.priceListRepository.create({
			name: dto.name,
			coef: dto.coef,
			deliveryDays: dto.deliveryDays,
			updateDays: dto.updateDays || 999,
			department: department,
			type: priceType,
			multiplicitySaleTemplate,
			status: dto.status,
			currencyId: dto.currencyId,
			currencyValue: dto.currencyValue,
			priceCode1c: dto.priceCode1c,
			trusted: dto.trusted,
			deliveryProb: dto.deliveryProb,
			deliveryProbId: dto.deliveryProbId,
			minSum: dto.minSum,
			autoLoadingFormulas: dto.autoLoadingFormulas,
			autoLoadingEmail: dto.autoLoadingEmail,
			autoLoadingEnabled: dto.autoLoadingEnabled,
			autoLoadEmailSettings: this.normalizeAutoLoadEmailSettings(dto.autoLoadEmailSettings),
			uploadMapping: dto.uploadMapping,
			contractor: contractor,
		});

		await this.em.persistAndFlush(priceList);

		// Отправляем данные в 1С через OData только в production окружении
		if (this.coreConfig.env === Environments.PRODUCTION) {
			try {
				// 1. Создаем в Альфа
				const alfaResult = await this.sendTo1C(priceList, department);

				// Проверяем результат от Альфа
				if (!alfaResult || alfaResult.error) {
					throw new Error(
						`Альфа вернула ошибку: ${alfaResult?.error || 'Неизвестная ошибка'}`,
					);
				}

				// Получаем Ref_Key из ответа Альфа
				const refKey = alfaResult.Ref_Key;
				if (!refKey) {
					throw new Error('Альфа не вернула Ref_Key');
				}

				// Сохраняем Ref_Key в onecId
				priceList.onecId = refKey;

				// Обновляем price_code_1c из ответа Альфа
				if (alfaResult.Code) {
					priceList.priceCode1c = alfaResult.Code;
				}

				// Сохраняем изменения в БД
				await this.em.persistAndFlush(priceList);

				// 2. Создаем в КА
				try {
					await this.em.populate(priceList, [
						'department.warehouse',
						'type',
						'contractor',
					]);
					const warehouse = priceList.department.warehouse;

					const kaResult = await this.pricelistOdataService.createPricelistInKA(
						priceList,
						department,
						warehouse,
						refKey,
					);

					// После создания в КА обновляем через patch с Ref_Key из Альфа
					// чтобы связать записи в обеих системах (используем refKey из Альфа)
					if (warehouse && kaResult) {
						// Обновляем через patch, используя Ref_Key из Альфа как идентификатор
						// patchPriceList1c использует priceList.onecId, который уже установлен из Альфа
						await this.pricelistOdataService.patchPriceList1c(priceList, warehouse);
					}

					console.log('Прайс-лист успешно создан в КА:', kaResult);
				} catch (kaError) {
					// Если не удалось создать в КА, логируем ошибку, но не удаляем из БД
					// т.к. запись в Альфа уже создана
					console.error('Ошибка при создании прайс-листа в КА:', kaError);
					// Можно добавить флаг или поле для отслеживания статуса синхронизации
				}

				console.log('Прайс-лист успешно создан в Альфа:', alfaResult);
			} catch (error) {
				// Если не удалось отправить в 1С или 1С вернула ошибку, удаляем прайс-лист из БД
				console.error('Ошибка при отправке данных в 1С, удаляю прайс-лист из БД:', error);
				await this.em.removeAndFlush(priceList);
				throw new Error(`Не удалось создать прайс-лист в 1С: ${error.message}`);
			}
		}

		return this.mapToModel(priceList);
	}

	async updatePricelist(dto: PriceListUpdateType): Promise<PriceListFields> {
		// Получаем существующий прайс-лист
		const priceList = await this.priceListRepository.findOne(
			{ id: dto.id },
			{ populate: ['department', 'type', 'multiplicitySaleTemplate', 'contractor'] },
		);
		if (!priceList) {
			throw new Error(`Прайс-лист с id ${dto.id} не найден`);
		}

		// Снимок полей, которые уходят в 1С КА/Альфа — обновлять 1С только при их изменении
		const before1C = {
			name: priceList.name,
			deliveryDays: priceList.deliveryDays,
			priceCode1c: priceList.priceCode1c,
			status: priceList.status,
			typeId: priceList.type?.id,
			contractorId: priceList.contractor?.id ?? null,
			departmentId: priceList.department?.id,
		};

		// Обновляем только переданные поля
		if (dto.name !== undefined) {
			priceList.name = dto.name;
		}
		if (dto.coef !== undefined) {
			priceList.coef = dto.coef;
		}
		if (dto.deliveryDays !== undefined) {
			priceList.deliveryDays = dto.deliveryDays;
		}
		if (dto.updateDays !== undefined) {
			priceList.updateDays = dto.updateDays;
		}
		if (dto.status !== undefined) {
			priceList.status = dto.status;
		}
		if (dto.currencyId !== undefined) {
			priceList.currencyId = dto.currencyId;
		}
		if (dto.currencyValue !== undefined) {
			priceList.currencyValue = dto.currencyValue;
		}
		if (dto.priceCode1c !== undefined) {
			priceList.priceCode1c = dto.priceCode1c;
		}
		if (dto.trusted !== undefined) {
			priceList.trusted = dto.trusted;
		}
		if (dto.deliveryProb !== undefined) {
			priceList.deliveryProb = dto.deliveryProb;
		}
		if (dto.deliveryProbId !== undefined) {
			priceList.deliveryProbId = dto.deliveryProbId;
		}
		if (dto.minSum !== undefined) {
			priceList.minSum = dto.minSum;
		}
		if (dto.autoLoadingFormulas !== undefined) {
			priceList.autoLoadingFormulas = dto.autoLoadingFormulas;
		}
		if (dto.autoLoadingEmail !== undefined) {
			priceList.autoLoadingEmail = dto.autoLoadingEmail;
		}
		if (dto.autoLoadingEnabled !== undefined) {
			priceList.autoLoadingEnabled = dto.autoLoadingEnabled;
		}
		if (dto.autoLoadEmailSettings !== undefined) {
			priceList.autoLoadEmailSettings = this.normalizeAutoLoadEmailSettings(
				dto.autoLoadEmailSettings,
			);
		}
		if (dto.uploadMapping !== undefined) {
			priceList.uploadMapping = dto.uploadMapping;
		}

		// Обновляем партнера, если передан
		if (dto.departmentId !== undefined) {
			const department = await this.departmentRepository.findOne({ id: dto.departmentId });
			if (!department) {
				throw new Error(`Партнер с id ${dto.departmentId} не найден`);
			}
			priceList.department = department;
		}

		// Обновляем тип цены, если передан
		if (dto.type !== undefined) {
			const priceType = await this.priceTypeRepository.findOne({ id: dto.typeId });
			if (!priceType) {
				throw new Error(`Тип цены с id ${dto.type} не найден`);
			}
			priceList.type = priceType;
		}

		// Обновляем шаблон кратности продаж, если передан
		if (dto.multiplicitySaleTemplateId !== undefined) {
			const multiplicitySaleTemplate = await this.multiplicitySaleTemplateRepository.findOne({
				id: dto.multiplicitySaleTemplateId,
			});
			if (!multiplicitySaleTemplate) {
				throw new Error(
					`Шаблон кратности продаж с id ${dto.multiplicitySaleTemplateId} не найден`,
				);
			}
			priceList.multiplicitySaleTemplate = multiplicitySaleTemplate;
		}

		// Обновляем контрагента, если передан
		if (dto.contractorId !== undefined) {
			if (dto.contractorId === null) {
				priceList.contractor = null;
			} else {
				const contractor = await this.em.findOne(ContractorEntity, {
					id: dto.contractorId,
				});
				if (!contractor) {
					throw new Error(`Контрагент с id ${dto.contractorId} не найден`);
				}
				priceList.contractor = contractor;
			}
		}

		// Явно помечаем сущность как изменённую и сохраняем
		this.em.persist(priceList);
		await this.em.flush();

		// Обновляем в 1С КА только при изменении полей, которые туда уходят (при обновлении — только patch, не создаём)
		if (this.coreConfig.env === Environments.PRODUCTION && priceList.onecId) {
			const after1C = {
				name: priceList.name,
				deliveryDays: priceList.deliveryDays,
				priceCode1c: priceList.priceCode1c,
				status: priceList.status,
				typeId: priceList.type?.id,
				contractorId: priceList.contractor?.id ?? null,
				departmentId: priceList.department?.id,
			};
			const changed =
				before1C.name !== after1C.name ||
				before1C.deliveryDays !== after1C.deliveryDays ||
				before1C.priceCode1c !== after1C.priceCode1c ||
				before1C.status !== after1C.status ||
				before1C.typeId !== after1C.typeId ||
				before1C.contractorId !== after1C.contractorId ||
				before1C.departmentId !== after1C.departmentId;

			if (changed) {
				try {
					await this.em.populate(priceList, [
						'department.warehouse',
						'contractor',
						'type',
					]);
					const warehouse = priceList.department.warehouse;
					if (warehouse) {
						await this.pricelistOdataService.patchPriceList1c(priceList, warehouse);
					}
				} catch (error) {
					console.error('Error updating pricelist in 1C:', error);
				}
			}
		}

		return this.mapToModel(priceList);
	}

	private async sendTo1C(priceList: PriceListEntity, department: DepartmentEntity): Promise<any> {
		// Отправляем данные в 1С
		const result = await this.pricelistOdataService.createPricelist(priceList, department);
		return result;
	}

	public mapToModel(entity: PriceListEntity): PriceListFields {
		return {
			id: entity.id,
			dateCreate: entity.dateCreate?.toISOString(),
			status: entity.status,
			currencyId: entity.currencyId,
			deliveryDays: entity.deliveryDays || undefined,
			coef: entity.coef || 1,
			name: entity.name,
			priceCode1c: entity.priceCode1c,
			updateDays: entity.updateDays,
			trusted: entity.trusted,
			departmentId: entity.department?.id,
			department: entity.department
				? {
						id: entity.department.id,
						title: entity.department.title,
						address: entity.department.address,
						workTime: entity.department.workTime,
						telephone: entity.department.telephone,
						email: entity.department.email,
						map: entity.department.map,
						timezone: entity.department.timezone,
						warehouseCode: entity.department.warehouseCode,
						shortName: entity.department.shortName,
						linkYaMap: entity.department.linkYaMap,
						linkYaNavi: entity.department.linkYaNavi,
					}
				: undefined,
			typeId: entity.type?.id,
			type: entity.type
				? {
						id: entity.type.id,
						name: entity.type.name,
					}
				: undefined,
			deliveryProb: entity.deliveryProb,
			deliveryProbId: entity.deliveryProbId,
			minSum: entity.minSum,
			multiplicitySaleTemplateId: entity.multiplicitySaleTemplate?.id,
			multiplicitySaleTemplate: entity.multiplicitySaleTemplate
				? {
						id: entity.multiplicitySaleTemplate.id,
						name: entity.multiplicitySaleTemplate.name,
						description: entity.multiplicitySaleTemplate.description,
					}
				: undefined,
			autoLoadingFormulas: entity.autoLoadingFormulas,
			autoLoadingEmail: entity.autoLoadingEmail,
			autoLoadingEnabled: entity.autoLoadingEnabled,
			autoLoadEmailSettings: entity.autoLoadEmailSettings,
			uploadMapping: entity.uploadMapping,
			onecId: entity.onecId,
			contractorId: entity.contractor?.id,
			contractor: entity.contractor
				? {
						id: entity.contractor.id,
						title: entity.contractor.title,
						inn: entity.contractor.inn,
						kpp: entity.contractor.kpp,
						uid1c: entity.contractor.uid1c,
						firstName: entity.contractor.firstName,
						secondName: entity.contractor.secondName,
						lastName: entity.contractor.lastName,
						fullName: entity.contractor.fullName,
						typeId: entity.contractor.type?.id,
					}
				: undefined,
		};
	}

	async findAll(): Promise<PriceListFields[]> {
		const priceLists = await this.priceListRepository.findAll({
			populate: ['department', 'type', 'multiplicitySaleTemplate'],
		});
		return priceLists.map(pl => this.mapToModel(pl));
	}

	async findOne(id: PriceListID): Promise<PriceListFields> {
		const priceList = await this.priceListRepository.findOne(
			{ id },
			{ populate: ['department', 'type', 'multiplicitySaleTemplate'] },
		);
		if (!priceList) {
			throw new Error(`Прайс-лист с id ${id} не найден`);
		}
		return this.mapToModel(priceList);
	}

	async createIn1C(id: PriceListID): Promise<PriceListFields> {
		// Получаем прайс-лист с партнером
		const priceList = await this.priceListRepository.findOne(
			{ id },
			{ populate: ['department', 'type', 'multiplicitySaleTemplate'] },
		);
		if (!priceList) {
			throw new Error(`Прайс-лист с id ${id} не найден`);
		}

		// Проверяем, что price_code_1c уже заполнено - если да, просто возвращаем прайс-лист
		if (priceList.priceCode1c) {
			console.log(
				`Прайс-лист с id ${id} уже имеет price_code_1c: ${priceList.priceCode1c}, возвращаю существующий`,
			);
			return this.mapToModel(priceList);
		}

		// Отправляем данные в 1С через OData только в production окружении
		if (this.coreConfig.env === Environments.PRODUCTION) {
			try {
				// Отправляем данные в 1С через OData
				const result = await this.sendTo1C(priceList, priceList.department);

				// Проверяем результат от 1С
				if (!result || result.error) {
					throw new Error(`1С вернула ошибку: ${result?.error || 'Неизвестная ошибка'}`);
				}

				// Обновляем price_code_1c из ответа 1С
				if (result.Code) {
					priceList.priceCode1c = result.Code;
					await this.em.persistAndFlush(priceList);
				}

				console.log('Прайс-лист успешно создан в 1С:', result);
			} catch (error) {
				console.error('Ошибка при создании прайс-листа в 1С:', error);
				throw new Error(`Не удалось создать прайс-лист в 1С: ${error.message}`);
			}
		}

		return this.mapToModel(priceList);
	}
}
