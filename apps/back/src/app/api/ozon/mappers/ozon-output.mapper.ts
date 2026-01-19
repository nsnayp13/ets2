import { Injectable } from '@nestjs/common';
import { BonusPersonEntity } from '@ets/service';
import { OzonOutput } from '../model/ozon.output';

@Injectable()
export class OzonOutputMapper {
	entityToOutput(entity: BonusPersonEntity): OzonOutput {
		const output = new OzonOutput();
		output.id = entity.id;
		output.contactPersonId = entity.contactPerson.id;
		output.phoneId = entity.phone.id;
		output.approved = entity.approved;
		output.dateCreate = entity.dateCreate;
		return output;
	}
}
