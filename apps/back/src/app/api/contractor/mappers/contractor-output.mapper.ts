import { Injectable } from '@nestjs/common';
import { ContractorEntity } from '@ets/service';
import { ContractorOutput } from '../model/contractor.output';

@Injectable()
export class ContractorOutputMapper {
	entityToOutput(entity: ContractorEntity): ContractorOutput {
		const output = new ContractorOutput();

		output.id = entity.id;
		output.title = entity.title || undefined;
		output.inn = entity.inn || undefined;
		output.kpp = entity.kpp || undefined;
		output.code1c = entity.code1c || undefined;
		output.uid1c = entity.uid1c || null;
		output.firstName = entity.firstName || undefined;
		output.secondName = entity.secondName || undefined;
		output.lastName = entity.lastName || undefined;
		output.fullName = entity.fullName || undefined;
		output.typeId = entity.type.id;

		return output;
	}
}
