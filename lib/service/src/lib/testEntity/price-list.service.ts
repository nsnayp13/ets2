import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/postgresql';
import { PriceListEntity } from './price-list.entity';
import { PriceListModel } from './price-list.model';
import { CreatePricelistDto } from './create-pricelist.dto';
import { PartnerEntity } from '../department/partner.entity';
import { PriceTypeEntity } from './price-type.entity';
import { MultiplicitySaleTemplateEntity } from './multiplicity-sale-template.entity';
import { PricelistOdataService, Pricelist1CData } from '../odata/pricelist-odata.service';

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

	async createPricelist(dto: CreatePricelistDto): Promise<PriceListModel> {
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
			status: 'Wk',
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

			// Обновляем code_1c из ответа 1С
			if (result.Code) {
				priceList.code1c = result.Code;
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

	private async sendTo1C(priceList: PriceListEntity, partner: PartnerEntity): Promise<any> {
		const odataData: Pricelist1CData = {
			DeletionMark: false,
			Owner_Key: '577ba0a5-5a9d-11e8-80f3-00155d0a0c03', // ETS organization
			Description: priceList.id.toString(), // ID прайса из нашей БД
			Производитель_Key: '00000000-0000-0000-0000-000000000000',
			Валюта_Key: '8a5394a1-8486-11e1-8169-002522796989', // RUB
			ФайлИсточникДанных: false,
			СтрокаПодключения: '',
			Разделитель: ';',
			ИмяТаблицы: '',
			СтрокаНачалоУдалить: '0',
			СтрокаКонецУдалить: '0',
			КодоваяСтраница: 'Создано на',
			ИмяПоляЗаменяемого: '',
			ИмяПоляЗаменителя: '',
			НоменклатурнаяГруппа_Key: '00000000-0000-0000-0000-000000000000',
			ТипЦен_Key: '00000000-0000-0000-0000-000000000000',
			ОтветственноеПодразделение_Key: '00000000-0000-0000-0000-000000000000',
			СрокАктуальностиПредложений: '0',
			СрокПоставкиМинимальный: priceList.deliveryDays?.toString() || '0',
			СрокПоставкиМаксимальный: priceList.deliveryDays?.toString() || '0',
			КоэффициентПересчетаВеса: priceList.coef || 0,
			ВидПрайсЛиста: 'ПрайсЛистПоставщика',
			БазовыйПрайсЛист_Key: '00000000-0000-0000-0000-000000000000',
			ХранитьДанныеЛокально: false,
			НеФорматироватьКлючевыеПоля: false,
			ЦенаВключаетНДС: false,
			СтавкаНДС_Key: '3c7ddaab-029a-11e9-8127-00155d0a0c03',
			_ЛВГ_НазваниеССайта: priceList.name, // name
			_ЛВГ_РегионПрайса: partner.title || 'Москва', // partner.title
		};

		// Отправляем данные в 1С
		const result = await this.pricelistOdataService.createPricelist(odataData);
		return result;
	}

	private mapToModel(entity: PriceListEntity): PriceListModel {
		return {
			id: entity.id,
			dateCreate: entity.dateCreate?.toISOString(),
			status: entity.status,
			currencyId: entity.currencyId,
			deliveryDays: entity.deliveryDays || undefined,
			coef: entity.coef || 1,
			name: entity.name,
			code1c: entity.code1c,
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

	async findAll(): Promise<PriceListModel[]> {
		const priceLists = await this.priceListRepository.findAll({
			populate: ['department', 'type', 'multiplicitySaleTemplate'],
		});
		return priceLists.map(pl => this.mapToModel(pl));
	}

	async findOne(id: number): Promise<PriceListModel> {
		const priceList = await this.priceListRepository.findOne(
			{ id },
			{ populate: ['department', 'type', 'multiplicitySaleTemplate'] },
		);
		if (!priceList) {
			throw new Error(`Прайс-лист с id ${id} не найден`);
		}
		return this.mapToModel(priceList);
	}
}
