import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/core';
import { InjectRepository } from '@mikro-orm/nestjs';
import { PriceListEntity } from './price-list.entity';
import {
	CreatePricelistInterface,
	UpdatePricelistInterface,
	BasePricelistInterface,
} from './pricelist.interface';
import { PartnerEntity } from '../department/partner.entity';
import { PriceTypeEntity } from '../testEntity/price-type.entity';
import { MultiplicitySaleTemplateEntity } from '../testEntity/multiplicity-sale-template.entity';
import { PricelistOdataService } from '../odata/pricelist-odata.service';

@Injectable()
export class PriceListService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(PriceListEntity)
		private readonly priceListRepository: EntityRepository<PriceListEntity>,
		@InjectRepository(PartnerEntity)
		private readonly partnerRepository: EntityRepository<PartnerEntity>,
		@InjectRepository(PriceTypeEntity)
		private readonly priceTypeRepository: EntityRepository<PriceTypeEntity>,
		@InjectRepository(MultiplicitySaleTemplateEntity)
		private readonly multiplicitySaleTemplateRepository: EntityRepository<MultiplicitySaleTemplateEntity>,
		private readonly pricelistOdataService: PricelistOdataService,
	) {}

	async createPricelist(dto: CreatePricelistInterface): Promise<BasePricelistInterface> {
		// Получаем партнера
		const partner = await this.partnerRepository.findOne({ id: dto.partnerId });
		if (!partner) {
			throw new Error(`Партнер с id ${dto.partnerId} не найден`);
		}

		// Получаем тип цены (по умолчанию 1)
		const priceType = await this.priceTypeRepository.findOne({ id: 1 });
		if (!priceType) {
			throw new Error('Тип цены с id 1 не найден');
		}

		// Получаем шаблон кратности продаж (по умолчанию 1)
		const multiplicitySaleTemplate = await this.multiplicitySaleTemplateRepository.findOne({
			id: 1,
		});
		if (!multiplicitySaleTemplate) {
			throw new Error('Шаблон кратности продаж с id 1 не найден');
		}

		// Создаем прайс-лист
		const priceList = this.priceListRepository.create({
			name: dto.name,
			coef: dto.coef,
			deliveryDays: dto.deliveryDays,
			updateDays: dto.updateDays || 999,
			department: partner,
			type: priceType,
			multiplicitySaleTemplate,
			status: dto.status || 'Wk',
			currencyId: 'RUB',
			deliveryProb: 100,
			deliveryProbId: 5,
			minSum: '1.00',
		});

		await this.em.persistAndFlush(priceList);

		try {
			// Отправляем данные в 1С через OData
			const result = await this.sendTo1C(priceList, partner);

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
			// Если не удалось отправить в 1С или 1С вернула ошибку, удаляем прайс-лист из БД
			console.error('Ошибка при отправке данных в 1С, удаляю прайс-лист из БД:', error);
			await this.em.removeAndFlush(priceList);
			throw new Error(`Не удалось создать прайс-лист в 1С: ${error.message}`);
		}

		return this.mapToModel(priceList);
	}

	async updatePricelist(dto: UpdatePricelistInterface): Promise<BasePricelistInterface> {
		// Получаем существующий прайс-лист
		const priceList = await this.priceListRepository.findOne(
			{ id: dto.id },
			{ populate: ['department', 'type', 'multiplicitySaleTemplate'] },
		);
		if (!priceList) {
			throw new Error(`Прайс-лист с id ${dto.id} не найден`);
		}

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

		// Обновляем партнера, если передан
		if (dto.partnerId !== undefined) {
			const partner = await this.partnerRepository.findOne({ id: dto.partnerId });
			if (!partner) {
				throw new Error(`Партнер с id ${dto.partnerId} не найден`);
			}
			priceList.department = partner;
		}

		await this.em.persistAndFlush(priceList);

		// Обновляем в 1С, если есть price_code_1c
		if (priceList.priceCode1c) {
			try {
				await this.updateIn1C(priceList, priceList.department);
				console.log('Прайс-лист успешно обновлен в 1С');
			} catch (error) {
				console.error('Ошибка при обновлении прайс-листа в 1С:', error);
				// Не прерываем обновление в БД, если не удалось обновить в 1С
			}
		}

		return this.mapToModel(priceList);
	}

	private async sendTo1C(priceList: PriceListEntity, partner: PartnerEntity): Promise<any> {
		// Отправляем данные в 1С
		const result = await this.pricelistOdataService.createPricelist(priceList, partner);
		return result;
	}

	private async updateIn1C(priceList: PriceListEntity, partner: PartnerEntity): Promise<void> {
		// Обновляем данные в 1С по коду
		await this.pricelistOdataService.updatePricelistByCode(
			priceList.priceCode1c,
			priceList,
			partner,
		);
	}

	private mapToModel(entity: PriceListEntity): BasePricelistInterface {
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
			partnerId: entity.department.id,
			type: entity.type.id,
			deliveryProb: entity.deliveryProb,
			deliveryProbId: entity.deliveryProbId,
			minSum: entity.minSum,
			multiplicitySaleTemplateId: entity.multiplicitySaleTemplate.id,
		};
	}

	async findAll(): Promise<BasePricelistInterface[]> {
		const priceLists = await this.priceListRepository.findAll({
			populate: ['department', 'type', 'multiplicitySaleTemplate'],
		});
		return priceLists.map(pl => this.mapToModel(pl));
	}

	async findOne(id: number): Promise<BasePricelistInterface> {
		const priceList = await this.priceListRepository.findOne(
			{ id },
			{ populate: ['department', 'type', 'multiplicitySaleTemplate'] },
		);
		if (!priceList) {
			throw new Error(`Прайс-лист с id ${id} не найден`);
		}
		return this.mapToModel(priceList);
	}

	async createIn1C(id: number): Promise<BasePricelistInterface> {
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

		return this.mapToModel(priceList);
	}
}
