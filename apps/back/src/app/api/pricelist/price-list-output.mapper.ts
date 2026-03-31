import { Injectable } from '@nestjs/common';
import { PriceListEntity } from '@ets/service';
import { PriceListOutput } from './model/price-list.output';

@Injectable()
export class PriceListOutputMapper {
	entityToOutput(entity: PriceListEntity): PriceListOutput {
		return {
			id: entity.id,
			dateCreate: entity.dateCreate?.toISOString(),
			status: entity.status,
			currencyId: entity.currencyId,
			currencyValue: entity.currencyValue ? Number(entity.currencyValue) : undefined,
			deliveryDays: entity.deliveryDays,
			coef: entity.coef,
			name: entity.name,
			priceCode1c: entity.priceCode1c,
			updateDays: entity.updateDays,
			trusted: entity.trusted,
			deliveryProb: entity.deliveryProb,
			deliveryProbId: entity.deliveryProbId,
			minSum: entity.minSum,
			autoLoadingFormulas: entity.autoLoadingFormulas,
			autoLoadingEmail: entity.autoLoadingEmail,
			autoLoadingEnabled: entity.autoLoadingEnabled,
			autoLoadEmailSettings: entity.autoLoadEmailSettings,
			uploadMapping: entity.uploadMapping,
			onecId: entity.onecId,
			// FK поля для DataLoaders
			departmentId: entity.department?.id,
			typeId: entity.type?.id,
			multiplicitySaleTemplateId: entity.multiplicitySaleTemplate?.id,
			contractorId: entity.contractor?.id,
		};
	}
}
