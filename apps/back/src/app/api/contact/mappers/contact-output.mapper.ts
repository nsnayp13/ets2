import { Injectable } from '@nestjs/common';
import { ContactEntity } from '@ets/service';
import { ContactOutput } from '../model/contact.output';
import { ContactPhoneOutputMapper } from './contact-phone-output.mapper';

/**
 * Contact Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования ContactEntity (из lib/service) в ContactOutput (GraphQL модель).
 * Принимает Entity с полными данными, возвращает Output модель с простыми данными и телефонами.
 */
@Injectable()
export class ContactOutputMapper {
	constructor(private readonly contactPhoneOutputMapper: ContactPhoneOutputMapper) {}

	/**
	 * Преобразование Entity в Output модель
	 *
	 * @description Преобразует ContactEntity в ContactOutput, извлекая простые данные и телефоны.
	 *
	 * @param entity - ContactEntity с полными данными из lib/service (должен быть популирован phones)
	 * @returns ContactOutput - GraphQL Output модель с простыми данными и телефонами
	 */
	entityToOutput(entity: ContactEntity): ContactOutput {
		const output = new ContactOutput();

		output.id = entity.id;
		output.name = entity.name ?? null;
		output.secondName = entity.secondName ?? null;
		output.lastName = entity.lastName ?? null;
		output.position = entity.position ?? null;
		output.enabled = entity.enabled ?? true;

		// Маппим телефоны, если они загружены
		if (entity.phones && entity.phones.isInitialized()) {
			output.phones = entity.phones
				.getItems()
				.map(phone => this.contactPhoneOutputMapper.entityToOutput(phone));
		} else {
			output.phones = null;
		}

		return output;
	}
}
