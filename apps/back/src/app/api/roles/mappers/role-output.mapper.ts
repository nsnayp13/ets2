import { Injectable } from '@nestjs/common';
import { RoleEntity } from '@ets/service';
import { RoleOutput } from '../model/role.output';

/**
 * RoleOutputMapper - Маппер для преобразования RoleEntity в RoleOutput
 *
 * @description Синхронный маппер для преобразования Entity в Output модель.
 * Преобразует FK связи в ID поля для GraphQL схемы.
 */
@Injectable()
export class RoleOutputMapper {
	/**
	 * Преобразует RoleEntity в RoleOutput
	 *
	 * @param entity - Entity роль из базы данных
	 * @returns RoleOutput - Output модель для GraphQL
	 */
	entityToOutput(entity: RoleEntity): RoleOutput {
		return {
			id: entity.id,
			name: entity.name,
			description: entity.description || undefined,
			title: entity.title || undefined,
			priority: entity.priority || undefined,
			moduleId: entity.module.id,
		};
	}
}
