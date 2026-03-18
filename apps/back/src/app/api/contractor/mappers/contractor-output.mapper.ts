import { Injectable } from '@nestjs/common';
import { ContractorEntity, ContractorTypeEntity } from '@ets/service';
import { ContractorOutput, ContractorLinkedClientOutput } from '../model/contractor.output';
import { ContractorTypeOutput } from '../model/contractor-type.output';
import { DadataContractorData } from '@ets/service';
import { StatusDebtOutput } from '../model/status-debt.output';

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
		output.address = entity.address ?? undefined;
		output.typeId = entity.type.id;
		output.type = this.typeEntityToOutput(entity.type);
		output.statusDebtId =
			entity.statusDebt != null
				? ((entity.statusDebt as { id?: number }).id ?? undefined)
				: undefined;

		// Связи с клиентами (только для контрагентов из БД при поиске)
		if (entity.clientContractors?.isInitialized?.()) {
			output.linkedClients = entity.clientContractors.getItems().map(cc => {
				const item = new ContractorLinkedClientOutput();
				item.id = cc.client.id;
				item.companyName = cc.client.company?.name ?? null;
				return item;
			});
		}

		return output;
	}

	/**
	 * Маппинг из dadata в ContractorOutput — как в siteapi findContractor (поля output не меняем).
	 * title = value, full_name → fullName, inn, kpp ('' при отсутствии), requisite_type_id → typeId.
	 */
	dadataToOutput(data: DadataContractorData): ContractorOutput {
		const output = new ContractorOutput();

		output.id = null;
		output.title = data.title ?? '';
		output.inn = data.inn ?? undefined;
		output.kpp = data.kpp ?? '';
		output.code1c = undefined;
		output.uid1c = null;
		output.firstName = undefined;
		output.secondName = undefined;
		output.lastName = undefined;
		output.fullName = data.fullName ?? '';
		output.address = data.address ?? '';
		output.typeId = data.typeId;
		output.type = this.typeIdToOutput(data.typeId);
		// У контрагентов из dadata связей с клиентами нет
		output.linkedClients = null;
		output.statusDebtId = null;

		return output;
	}

	statusDebtEntityToOutput(entity: {
		id: number;
		name?: string | null;
		description?: string | null;
		priority?: number | null;
	}): StatusDebtOutput {
		const out = new StatusDebtOutput();
		out.id = entity.id;
		out.name = entity.name ?? null;
		out.description = entity.description ?? null;
		out.priority = entity.priority ?? null;
		return out;
	}

	typeEntityToOutput(entity: ContractorTypeEntity): ContractorTypeOutput {
		const output = new ContractorTypeOutput();
		output.id = entity.id;
		return output;
	}

	typeIdToOutput(typeId: number): ContractorTypeOutput {
		const output = new ContractorTypeOutput();
		output.id = typeId;
		return output;
	}
}
