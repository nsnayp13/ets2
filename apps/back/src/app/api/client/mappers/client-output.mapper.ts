import { Injectable } from '@nestjs/common';
import { ClientEntity } from '@ets/service';
import { ClientOutput } from '../model/client.output';

/**
 * Client Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования ClientEntity (из lib/service) в ClientOutput (GraphQL модель).
 * Принимает Entity с полными данными и связями, возвращает Output модель только с простыми данными.
 * Связи (company, department, responsible, accounts, contractors) извлекаются как ID и разрешаются через ResolveField методы.
 *
 * @param entity - ClientEntity из lib/service с полными данными и связями
 * @returns ClientOutput - GraphQL Output модель только с простыми данными
 */
@Injectable()
export class ClientOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @description Преобразует ClientEntity в ClientOutput, извлекая только простые данные.
	 * Связи (company, department, responsible) преобразуются в ID для последующего разрешения через ResolveField.
	 *
	 * @param entity - ClientEntity с полными данными и связями из lib/service
	 * @returns ClientOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: ClientEntity): ClientOutput {
		const output = new ClientOutput();

		output.id = entity.id;
		output.potential = entity.potential ?? null;
		output.companyId = entity.company.id;
		output.departmentId = entity.department.id;
		output.responsibleId = entity.responsible.id;
		output.statusId = entity.status?.id ?? null;
		output.statusBrakComment = entity.statusBrakComment ?? null;
		output.completless = entity.completless ?? null;
		output.description = entity.description ?? null;
		output.createdAt = entity.createdAt;

		return output;
	}
}
