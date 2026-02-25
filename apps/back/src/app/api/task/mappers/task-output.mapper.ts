import { Injectable } from '@nestjs/common';
import { TaskEntity } from '@ets/service';
import { TaskOutput } from '../model/task.output';

/**
 * Task Output Mapper
 *
 * @description Синхронный маппер для преобразования TaskEntity в TaskOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class TaskOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - TaskEntity с полными данными из lib/service
	 * @returns TaskOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: TaskEntity): TaskOutput {
		const output = new TaskOutput();

		output.id = entity.id;
		output.dateCreate = entity.dateCreate;
		output.dateCreateTz = entity.dateCreateTz ?? null;
		output.dateDeadlineTz = entity.dateDeadlineTz ?? null;
		output.dateStart = entity.dateStart;
		output.dateDeadline = entity.dateDeadline ?? null;
		output.dateClose = entity.dateClose ?? null;
		output.outOfDate = this.computeOutOfDate(
			entity.dateDeadline ?? null,
			entity.dateClose ?? null,
		);
		output.ownerId = entity.owner?.id ?? null;
		output.userId = entity.user?.id ?? 0;
		output.entityTypeId = entity.entityType?.id ?? null;
		output.entityId = entity.entityId ?? null;
		output.title = entity.title;
		output.shortDescription = entity.shortDescription ?? null;
		output.content = entity.content ?? null;
		output.typeId = entity.typeId;
		output.dateWaitEnd = entity.dateWaitEnd;
		output.groupId = entity.groupId ?? null;
		output.priorityId = entity.priorityId ?? null;
		output.forEveryClient = entity.forEveryClient ?? null;
		output.type = entity.type ?? null;

		return output;
	}

	/**
	 * Просрочена: если есть дедлайн — закрыта позже дедлайна или дедлайн уже прошёл (задача открыта).
	 */
	private computeOutOfDate(
		dateDeadline: Date | null,
		dateClose: Date | null,
	): boolean {
		if (!dateDeadline) return false;
		const deadlineTs = dateDeadline.getTime();
		if (dateClose) {
			return dateClose.getTime() > deadlineTs;
		}
		return Date.now() > deadlineTs;
	}
}
