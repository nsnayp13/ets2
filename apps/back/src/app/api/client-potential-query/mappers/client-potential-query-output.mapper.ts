import { Injectable } from '@nestjs/common';
import { ClientPotentialQueryEntity } from '@ets/service';
import { ClientPotentialQueryOutput } from '../model/client-potential-query.output';

/**
 * ClientPotentialQuery Output Mapper
 *
 * @description Синхронный маппер для преобразования ClientPotentialQueryEntity в ClientPotentialQueryOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class ClientPotentialQueryOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - ClientPotentialQueryEntity с полными данными из lib/service
	 * @returns ClientPotentialQueryOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: ClientPotentialQueryEntity): ClientPotentialQueryOutput {
		const output = new ClientPotentialQueryOutput();

		output.id = entity.id;
		output.companyDepartmentId = entity.companyDepartment?.id ?? 0;
		output.value = entity.value;
		output.userId = entity.user?.id ?? 0;
		output.dateCreate = entity.dateCreate;
		output.accepted = entity.accepted ?? null;
		output.acceptedUserId = entity.acceptedUser?.id ?? null;
		output.acceptedDate = entity.acceptedDate ?? null;

		return output;
	}
}
