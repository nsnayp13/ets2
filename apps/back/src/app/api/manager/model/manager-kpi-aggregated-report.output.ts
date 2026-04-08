import { Field, ObjectType } from '@nestjs/graphql';
import { ManagerKpiBaseOutput } from './manager-kpi-base.output';
import { ManagerKpiMetricsOutput } from './manager-kpi-metrics.output';

@ObjectType({
	description:
		'Сводные kpiBase + kpiMetrics без привязки к одному менеджеру (команда / компания)',
})
export class ManagerKpiAggregatedReportOutput {
	@Field(() => ManagerKpiBaseOutput)
	kpiBase!: ManagerKpiBaseOutput;

	@Field(() => ManagerKpiMetricsOutput)
	kpiMetrics!: ManagerKpiMetricsOutput;
}
