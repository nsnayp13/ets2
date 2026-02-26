import { Injectable } from '@nestjs/common';
import {
	LoyaltyProductEntity,
	LoyaltyProductParamEntity,
	LoyaltyProductImagesEntity,
	LoyaltyProductOfferEntity,
} from '@ets/service';
import { LoyaltyProductOutput } from '../model/loyalty-product.output';
import { LoyaltyProductImageOutput } from '../model/loyalty-product-image.output';
import { LoyaltyProductParamOutput } from '../model/loyalty-product-param.output';
import { LoyaltyProductOfferOutput } from '../model/loyalty-product-offer.output';

/**
 * LoyaltyProduct Output Mapper
 *
 * @description Синхронный маппер для преобразования LoyaltyProductEntity в LoyaltyProductOutput.
 * НЕ выполняет запросов к БД.
 * Все связи должны быть уже загружены через populate перед вызовом маппера.
 */
@Injectable()
export class LoyaltyProductOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - LoyaltyProductEntity с полными данными из lib/service
	 * @param srokFromMoscow - срок доставки из Москвы (опционально, для вычисления srok в offers)
	 * @param departmentId - ID департамента клиента (опционально, для вычисления srok в offers)
	 * @param departmentIds - Массив ID департаментов для фильтрации offers (опционально)
	 * @returns LoyaltyProductOutput - GraphQL Output модель
	 */
	entityToOutput(
		entity: LoyaltyProductEntity,
		srokFromMoscow?: number,
		departmentId?: number,
		departmentIds?: number[],
	): LoyaltyProductOutput {
		const output = new LoyaltyProductOutput();

		output.id = entity.id;
		output.name = entity.name;
		output.description = entity.description || undefined;
		output.price = entity.price;
		output.typeId = entity.typeId || undefined;
		output.enabled = entity.enabled;
		output.selfmade = entity.selfmade;
		output.basketProgram = entity.basketProgram;
		output.basketProgramMinSum = entity.basketProgramMinSum || undefined;
		output.onOrder = false; // TODO: определить логику для on_order
		output.max = entity.max ?? undefined;
		output.fileIds = entity.fileIds ?? null;

		// Маппинг изображений
		const images = entity.images.getItems();
		output.images = images.map(img => this.imageToOutput(img));

		// Маппинг параметров продуктов (products)
		const params = entity.loyaltyProductParams.getItems();
		output.products = params.map(param =>
			this.paramToOutput(
				param,
				images,
				entity.price,
				srokFromMoscow,
				departmentId,
				departmentIds,
			),
		);

		return output;
	}

	/**
	 * Преобразование изображения в Output модель
	 */
	private imageToOutput(entity: LoyaltyProductImagesEntity): LoyaltyProductImageOutput {
		const output = new LoyaltyProductImageOutput();
		output.id = entity.id;
		output.name = entity.name;
		output.path = entity.path;
		output.extension = null; // В entity нет поля extension
		output.blob = null; // В entity нет поля blob
		return output;
	}

	/**
	 * Преобразование параметра продукта в Output модель
	 */
	private paramToOutput(
		param: LoyaltyProductParamEntity,
		images: LoyaltyProductImagesEntity[],
		loyaltyProductPrice: number,
		srokFromMoscow?: number,
		departmentId?: number,
		departmentIds?: number[],
	): LoyaltyProductParamOutput {
		const output = new LoyaltyProductParamOutput();

		output.id = param.id;
		output.name = param.loyaltyProduct.name; // Имя берется из основного продукта
		output.images = images.map(img => this.imageToOutput(img)); // Те же изображения что и у основного продукта
		output.oem = param.product.oem;
		output.productId = param.product.id;
		output.description = param.loyaltyProduct.description || undefined; // Используем description из основного продукта
		output.brand = param.product.brand?.code || '';
		output.price = param.loyaltyProduct.price;
		output.max = param.loyaltyProduct.max || undefined;
		output.param = param.paramValue || undefined;

		// Маппинг предложений (offers)
		// Фильтруем offers по департаментам, продукту и qty > 0 (как в старой логике)
		const allOffers = param.product.loyaltyOffers?.getItems() || [];
		const offers = allOffers.filter(offer => {
			// Фильтр по департаментам
			if (departmentIds && departmentIds.length > 0) {
				if (!departmentIds.includes(offer.department.id)) {
					return false;
				}
			}
			// Фильтр по qty > 0
			if (offer.qty <= 0) {
				return false;
			}
			return true;
		});

		output.offers = offers.map(offer =>
			this.offerToOutput(offer, loyaltyProductPrice, srokFromMoscow, departmentId),
		);

		return output;
	}

	/**
	 * Преобразование предложения в Output модель
	 */
	private offerToOutput(
		offer: LoyaltyProductOfferEntity,
		loyaltyProductPrice: number,
		srokFromMoscow?: number,
		departmentId?: number,
	): LoyaltyProductOfferOutput {
		const output = new LoyaltyProductOfferOutput();

		output.id = offer.id;
		output.qty = offer.qty;
		output.departmentId = offer.department.id;

		// Вычисление srok (срока доставки)
		// Если предложение не из департамента клиента и есть срок из Москвы, используем его
		let srok = 0;
		if (srokFromMoscow !== undefined && departmentId !== undefined) {
			if (offer.department.id !== departmentId) {
				srok = srokFromMoscow;
			}
		}
		output.srok = srok;

		// Price берется из основного продукта лояльности
		// В примере данных price в offers совпадает с price основного продукта
		output.price = loyaltyProductPrice;

		return output;
	}
}
