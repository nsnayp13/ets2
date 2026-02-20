import { Injectable } from '@nestjs/common';
import { UserEntity } from '@ets/service';
import { UserOutput } from '../model/user.output';

/**
 * User Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования UserEntity (из lib/service) в UserOutput (GraphQL модель).
 * Принимает Entity с полными данными и связями, возвращает Output модель только с простыми данными.
 * Связи (department, partner, account) извлекаются как ID и разрешаются через ResolveField методы.
 *
 * @param entity - UserEntity из lib/service с полными данными и связями
 * @returns UserOutput - GraphQL Output модель только с простыми данными
 */
@Injectable()
export class UserOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @description Преобразует UserEntity в UserOutput, извлекая только простые данные.
	 * Связи (department, partner, account) преобразуются в ID для последующего разрешения через ResolveField.
	 *
	 * @param entity - UserEntity с полными данными и связями из lib/service
	 * @returns UserOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: UserEntity): UserOutput {
		const output = new UserOutput();

		output.id = entity.id;
		output.name = entity.name || undefined;
		output.name1c = entity.name1c || undefined;
		output.secondName = entity.secondName || undefined;
		output.lastName = entity.lastName || undefined;
		output.active = entity.active ?? true;
		output.sectionId = entity.section?.id || null;
		output.accountId = entity.account?.id || undefined;
		output.departmentId = entity.department?.id || null;
		output.email = entity.email || undefined;
		output.phoneWork = entity.phoneWork || undefined;
		output.showInListManager = entity.showInListManager || undefined;
		output.showInMonitor = entity.showInMonitor || undefined;
		output.showInContacts = entity.showInContacts || undefined;
		output.isFake = entity.isFake || undefined;
		output.bitrixId = entity.bitrixId || null;

		// Формирование shortName с проверками на пустые значения
		if (entity.lastName && entity.name && entity.name.length > 0) {
			output.shortName = `${entity.lastName} ${entity.name[0]}.`;
		} else {
			output.shortName = undefined;
		}

		// Формирование fullName с проверками на пустые значения
		// Порядок: lastName, name, secondName
		const parts: string[] = [];
		if (entity.lastName) parts.push(entity.lastName);
		if (entity.name) parts.push(entity.name);
		if (entity.secondName) parts.push(entity.secondName);
		output.fullName = parts.length > 0 ? parts.join(' ') : undefined;

		output.position = entity.position || undefined;
		output.photoFileId = entity.photoFile?.id || null;
		output.phonesLinked = entity.phonesLinked ?? null;

		return output;
	}
}
