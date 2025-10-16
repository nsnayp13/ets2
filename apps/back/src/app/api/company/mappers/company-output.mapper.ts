import { Injectable } from '@nestjs/common';
import { CompanyEntity } from '@ets/service';
import { CompanyOutput } from '../model/company.output';

/**
 * Company Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования CompanyEntity (из lib/service) в CompanyOutput (GraphQL модель).
 * Принимает Entity с полными данными и связями, возвращает Output модель только с простыми данными.
 * Связи (clients, loyalty) извлекаются как ID и разрешаются через ResolveField методы.
 *
 * @param entity - CompanyEntity из lib/service с полными данными и связями
 * @returns CompanyOutput - GraphQL Output модель только с простыми данными
 */
@Injectable()
export class CompanyOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @description Преобразует CompanyEntity в CompanyOutput, извлекая только простые данные.
	 * Связи (clients, loyalty) преобразуются в ID для последующего разрешения через ResolveField.
	 *
	 * @param entity - CompanyEntity с полными данными и связями из lib/service
	 * @returns CompanyOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: CompanyEntity): CompanyOutput {
		const output = new CompanyOutput();

		output.id = entity.id;
		output.name = entity.name || undefined;
		output.code1c = entity.code1c || undefined;
		output.active = entity.active ?? true;
		output.dateCreate = entity.dateCreate || undefined;

		return output;
	}
}
