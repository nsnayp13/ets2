import { Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import {
	DashOraProductMoveEntity,
	DashOraProductMoveRepository,
	type DashOraProductMoveInfo,
	UserEntity,
} from '@ets/service';
import { ComponentRightsCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { UserOutput } from '../users/model/user.output';
import { AdminDashOraProductMoveOutput } from './model/admin-dash-ora-product-move.output';
import { AdminDashOraProductMoveStatusOutput } from './model/admin-dash-ora-product-move-status.output';

function responsibleIdFromInfo(info: DashOraProductMoveInfo | null | undefined): number | null {
	if (info == null) return null;
	const id = info.responsibleId;
	return typeof id === 'number' && Number.isFinite(id) ? id : null;
}

@Resolver(() => AdminDashOraProductMoveOutput)
@UseGuards(AuthGuard)
export class DashOraProductMoveResolver {
	constructor(
		private readonly dashOraProductMoveRepo: DashOraProductMoveRepository,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
	) {}

	@Query(() => [AdminDashOraProductMoveOutput], {
		name: 'adminDashOraProductMoves',
		description: 'Список перемещений ORA для админского канбана (логистика / partner_map).',
	})
	async adminDashOraProductMoves(
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
	): Promise<AdminDashOraProductMoveOutput[]> {
		if (!componentRightsKeys.includes('partner_map')) {
			throw new ForbiddenException('Нет права доступа к разделу логистики (partner_map)');
		}
		const entities = await this.dashOraProductMoveRepo.findAllForAdminKanban();
		return entities.map(e => this.entityToOutput(e));
	}

	@ResolveField(() => UserOutput, {
		nullable: true,
		name: 'responsibleUser',
		description: 'Ответственный менеджер по user.id = info.responsibleId',
	})
	async responsibleUser(
		@Parent() parent: AdminDashOraProductMoveOutput,
	): Promise<UserOutput | null> {
		const id = responsibleIdFromInfo(parent.info ?? undefined);
		if (id == null) {
			return null;
		}
		const userEntity = await this.fkDataLoader.create(UserEntity).load(id);
		return userEntity ? this.userOutputMapper.entityToOutput(userEntity) : null;
	}

	private entityToOutput(entity: DashOraProductMoveEntity): AdminDashOraProductMoveOutput {
		const status: AdminDashOraProductMoveStatusOutput = {
			id: entity.status.id,
			name: entity.status.name,
		};
		return {
			documentId: entity.documentId,
			status,
			info: entity.info ?? null,
			bitrix: entity.bitrix ?? null,
			dm: entity.dm,
			deadline: entity.deadline,
			daysOverdue: entity.days_overdue,
			description: entity.description ?? null,
			datePlanDealEnd: entity.date_plan_deal_end ?? null,
			dateFactDealEnd: entity.date_fact_deal_end ?? null,
			deviantDaysRequest: entity.deviant_days_request ?? null,
			deviantDaysPickingSource: entity.deviant_days_picking_source ?? null,
			deviantDaysTransit: entity.deviant_days_transit ?? null,
			deviantDaysAcceptanceTarget: entity.deviant_days_acceptance_target ?? null,
			deviantDaysSendingToTk: entity.deviant_days_sending_to_tk ?? null,
			deviantDaysReceivedAtWarehouse: entity.deviant_days_received_at_warehouse ?? null,
			deviantDays: entity.deviant_days ?? null,
		};
	}
}
