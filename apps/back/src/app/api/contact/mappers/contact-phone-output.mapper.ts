import { Injectable } from '@nestjs/common';
import { ContactPhoneEntity } from '@ets/service';
import { ContactPhoneOutput } from '../model/contact-phone.output';

/**
 * Contact Phone Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования ContactPhoneEntity (из lib/service) в ContactPhoneOutput (GraphQL модель).
 */
@Injectable()
export class ContactPhoneOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - ContactPhoneEntity с полными данными из lib/service
	 * @returns ContactPhoneOutput - GraphQL Output модель
	 */
	entityToOutput(entity: ContactPhoneEntity): ContactPhoneOutput {
		const output = new ContactPhoneOutput();

		output.id = entity.id;
		output.phoneNumber = entity.phoneNumber ?? null;
		output.ext = entity.ext ?? null;

		return output;
	}
}
