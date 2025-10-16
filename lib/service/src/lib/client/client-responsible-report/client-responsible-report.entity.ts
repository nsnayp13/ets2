import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../../user/user.entity';
import { ClientResponsibleReportFields } from './client-responsible.type';
import { ClientResponsibleReportRepository } from './client-responsible-report.repository';

@Entity({
	tableName: 'client_responsible_report',
	repository: () => ClientResponsibleReportRepository,
})
export class ClientResponsibleReportEntity
	implements Omit<ClientResponsibleReportFields, 'userId'>
{
	@PrimaryKey()
	id!: number | null;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ nullable: false, columnType: 'date' })
	period: Date;

	@Property({ nullable: true })
	clientsNow: number | null;

	@Property({ nullable: true })
	clientsNew: number | null;

	@Property({ nullable: true })
	clientsFDM: number | null;

	@Property({ nullable: true })
	clientsNewWithPotential: number | null;

	@Property({ nullable: true })
	meetings: number | null;

	@Property({ nullable: true })
	callsClientsNew: number | null;

	@Property({ nullable: true })
	callsClientsFDM: number | null;

	@Property({ nullable: true })
	realizationClientsNew: number | null;

	@Property({ nullable: true })
	realizationClientsNewSum: number | null;

	@Property({ nullable: true })
	realizationClientsNowSum: number | null;

	@Property({ nullable: true })
	potentialPositive: number | null;

	@Property({ nullable: true })
	potentialNegative: number | null;

	@Property({ nullable: true })
	potentialFDM: number | null;

	@Property({ nullable: true })
	potentialNow: number | null;

	@Property({ nullable: true })
	potentialDiff: number | null;

	@Property({ nullable: true })
	clientsNowUnfilled: number | null;

	@Property({ nullable: true })
	potentialFill: number | null;

	@Property({ nullable: true })
	margin: number | null;

	@Property({ nullable: true })
	clientsNowPlan: number | null;

	@Property({ nullable: true })
	clientsNewPlan: number | null;

	@Property({ nullable: true })
	clientsFDMPlan: number | null;

	@Property({ nullable: true })
	clientsNewWithPotentialPlan: number | null;

	@Property({ nullable: true })
	meetingsPlan: number | null;

	@Property({ nullable: true })
	callsClientsNewPlan: number | null;

	@Property({ nullable: true })
	callsClientsFDMPlan: number | null;

	@Property({ nullable: true })
	realizationClientsNewPlan: number | null;

	@Property({ nullable: true })
	realizationClientsNewSumPlan: number | null;

	@Property({ nullable: true })
	potentialPositivePlan: number | null;

	@Property({ nullable: true })
	potentialNegativePlan: number | null;

	@Property({ nullable: true })
	potentialFDMPlan: number | null;

	@Property({ nullable: true })
	potentialNowPlan: number | null;

	@Property({ nullable: true })
	potentialDiffPlan: number | null;

	@Property({ nullable: true })
	clientsNowUnfilledPlan: number | null;

	@Property({ nullable: true })
	potentialFillPlan: number | null;

	@Property({ nullable: true })
	marginPlan: number | null;

	@Property({ nullable: true })
	plan: number | null;
}
