import { Injectable } from '@nestjs/common';
import { PartnerPeriodMapEntity } from '@ets/service';
import { PartnerPeriodMapOutput } from '../model/partner-period-map.output';

@Injectable()
export class PartnerPeriodMapOutputMapper {
	entityToOutput(entity: PartnerPeriodMapEntity): PartnerPeriodMapOutput {
		return {
			id: entity.id,
			periodTypeId: entity.periodType.id,
			fromId: entity.from.id,
			toId: entity.to.id,
			days: entity.days,
		};
	}
}
