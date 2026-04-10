import { registerEnumType } from '@nestjs/graphql';

/** Режим расчёта рекомендаций по коррекции плана (KPI New drawer). */
export enum KpiPlanCorrectionMode {
	EMPLOYEE = 'EMPLOYEE',
	TEAM = 'TEAM',
}

registerEnumType(KpiPlanCorrectionMode, {
	name: 'KpiPlanCorrectionMode',
	description: 'Сотрудник или команда секции',
});
