import { Injectable } from '@nestjs/common';
import { RealizationEntity } from '@ets/service';
import { RealizationOutput } from '../model/realization.output';

/**
 * Realization Output Mapper
 *
 * @description Синхронный маппер для преобразования RealizationEntity в RealizationOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField (DataLoader в резолвере).
 * Entity может приходить без populate связей: используем .id у Reference (MikroORM не подгружает связь).
 */
@Injectable()
export class RealizationOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - RealizationEntity с полными данными из lib/service
	 * @returns RealizationOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: RealizationEntity): RealizationOutput {
		const output = new RealizationOutput();

		output.id = entity.id;
		output.period = entity.period;
		output.debit = Number(entity.debit);
		output.isPaid = entity.isPaid;
		output.docName = entity.docName ?? null;
		output.datePayment = entity.datePayment ?? null;
		output.departmentId = entity.department?.id ?? null;
		output.authorId = entity.author?.id ?? null;
		output.contractorId = entity.contractor?.id ?? null;
		output.clientId = entity.client?.id ?? null;
		output.onecId = entity.onecId ?? null;

		return output;
	}
}
