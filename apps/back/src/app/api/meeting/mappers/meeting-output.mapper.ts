import { Injectable } from '@nestjs/common';
import { MeetingEntity } from '@ets/service';
import { MeetingOutput } from '../model/meeting.output';

/**
 * Meeting Output Mapper
 *
 * @description Синхронный маппер для преобразования MeetingEntity в MeetingOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class MeetingOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - MeetingEntity с полными данными из lib/service
	 * @returns MeetingOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: MeetingEntity): MeetingOutput {
		const output = new MeetingOutput();

		output.id = entity.id;
		output.clientId = entity.client?.id ?? 0;
		output.addressId = entity.address?.id ?? '';
		output.userId = entity.user?.id ?? 0;
		output.text1 = entity.text1 ?? null;
		output.text2 = entity.text2 ?? null;
		output.text3 = entity.text3 ?? null;
		output.date = entity.date;
		output.description = entity.description ?? null;
		output.dateCreate = entity.dateCreate;
		output.potential = entity.potential ?? null;
		output.wirksam = entity.wirksam ?? null;
		output.aggregateId = entity.aggregateId ?? null;
		output.aggregate = entity.aggregate ?? null;
		output.fileIds = entity.fileIds ?? null;

		return output;
	}
}
