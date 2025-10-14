import { Injectable } from '@nestjs/common';
import { PartnerEntity } from '@ets/service';
import { PartnerOutput } from './partner.output';

@Injectable()
export class PartnerOutputMapper {
	entityToOutput(entity: PartnerEntity): PartnerOutput {
		return {
			id: entity.id,
			title: entity.title,
			address: entity.address,
			workTime: entity.workTime,
			telephone: entity.telephone,
			email: entity.email,
			map: entity.map,
			timezone: entity.timezone,
			warehouseCode: entity.warehouseCode,
			shortName: entity.shortName,
			linkYaMap: entity.linkYaMap,
			linkYaNavi: entity.linkYaNavi,
		};
	}
}
