import { Injectable } from '@nestjs/common';
import { CallEntity } from '@ets/service';
import { CallOutput } from '../model/call.output';

/**
 * Call Output Mapper
 *
 * @description Синхронный маппер для преобразования CallEntity в CallOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class CallOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - CallEntity с полными данными из lib/service
	 * @returns CallOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: CallEntity): CallOutput {
		const output = new CallOutput();

		output.id = entity.id;
		// Для отображения используем dc (дата звонка), если date_create пустой (старые записи)
		output.dateCreate = entity.dateCreate ?? entity.dc ?? null;
		output.linkRecord = entity.linkRecord ?? null;
		output.clientId = entity?.client?.id ?? null;
		output.userId = entity?.user?.id ?? null;
		output.duration = entity.duration ?? null;
		output.incoming = entity.incoming ?? null;
		output.phoneNumber = entity.phoneNumber ?? null;
		output.ext = entity.ext ?? null;
		output.transcribe = entity.transcribe ?? null;
		output.bitrixId = entity.bitrixId ?? null;
		output.mango = entity.mango ? JSON.stringify(entity.mango) : null;
		output.providerId = entity.providerId ?? null;

		return output;
	}
}
