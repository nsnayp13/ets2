import { ApiProperty, ApiResponse } from '@nestjs/swagger';
import { ClientResponsibleReportResponseInterface } from '@ets/service';

@ApiResponse({ description: 'Responsible Report' })
export class ClientResponsibleReportResponseDto
	implements ClientResponsibleReportResponseInterface
{
	@ApiProperty()
	id: number;

	@ApiProperty({ description: 'Дата начала периода' })
	period: Date;

	@ApiProperty({ description: 'id пользователя' })
	userId: number;

	@ApiProperty({ description: 'Фамилия Имя пользователя' })
	user: string;

	@ApiProperty({
		description: 'Кол-во клиентов за которое сотрудник ответственен на текущий момент',
	})
	clientsNow: number | null;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов',
	})
	clientsNew: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	clientsNewOff: number | null;

	@ApiProperty({
		description: 'Кол-во "старых" клиентов',
	})
	clientsFDM: number | null;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов с установленным потенциалом на текущий момент',
	})
	clientsNewWithPotential: number | null;

	@ApiProperty({ description: 'Кол-во встреч по "текущим" клиентам этого сотрудника' })
	meetings: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	meetingsOff: number | null;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов с звонками от этого сотрудника в текущем месяце',
	})
	callsClientsNew: number | null;

	@ApiProperty({
		description:
			'Кол-во "старых" клиентов с звонками от этого сотрудника в текущем месяце на текущий момент',
	})
	callsClientsFDM: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	callsClientsFDMOff: number | null;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов с реализациями в текущем месяце на текущий момент',
	})
	realizationClientsNew: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	realizationClientsNewOff: number | null;

	@ApiProperty({ description: 'Сумма реализаций по "новым" клиентам' })
	realizationClientsNewSum: number | null;

	@ApiProperty({ description: 'Сумма реализаций по "всем" клиентам' })
	realizationClientsNowSum: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	realizationClientsNewSumOff: number | null;

	@ApiProperty({
		description:
			'Сумма общего увелечения потенциала всех (и убывших) клиентов менеджера на данный момент',
	})
	potentialPositive: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	potentialPositiveOff: number | null;

	@ApiProperty({
		description:
			'Сумма общего уменьшения потенциала всех (и убывших) клиентов менеджера на данный момент',
	})
	potentialNegative: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	potentialNegativeOff: number | null;

	@ApiProperty({ description: 'Сумма всех потенциалов "старых" клиентов' })
	potentialFDM: number | null;

	@ApiProperty({ description: 'Сумма всех потенциалов "текущих" клиентов' })
	potentialNow: number | null;

	@ApiProperty({ description: 'Разница потенциалов с начала месяц. Текущие - старые' })
	potentialDiff: number | null;

	@ApiProperty({ description: 'Количество текущих клиентов с незаполненной на 100% карточкой' })
	clientsNowUnfilled: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	clientsNowUnfilledOff: number | null;

	@ApiProperty({
		description: 'Процент соответствия потенциалов к суммам реализаций по "текущим" клиентам',
	})
	potentialFill: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	potentialFillOff: number | null;

	@ApiProperty({ description: 'Процент наценки по реализациям по "текущим" клиентам' })
	margin: number | null;

	@ApiProperty({
		description: 'Выполнение плана',
	})
	marginOff: number | null;

	@ApiProperty({
		description: 'ПЛАН. Кол-во клиентов за которое сотрудник ответственен на текущий момент',
	})
	clientsNowPlan: number | null;

	@ApiProperty({
		description: 'ПЛАН. Кол-во "новых" клиентов',
	})
	clientsNewPlan: number | null;

	@ApiProperty({
		description: 'ПЛАН. Кол-во "старых" клиентов',
	})
	clientsFDMPlan: number | null;

	@ApiProperty({
		description: 'ПЛАН. Кол-во "новых" клиентов с установленным потенциалом на текущий момент',
	})
	clientsNewWithPotentialPlan: number | null;

	@ApiProperty({ description: 'ПЛАН. Кол-во встреч по "текущим" клиентам этого сотрудника' })
	meetingsPlan: number | null;

	@ApiProperty({
		description:
			'ПЛАН. Кол-во "новых" клиентов с звонками от этого сотрудника в текущем месяце',
	})
	callsClientsNewPlan: number | null;

	@ApiProperty({
		description:
			'ПЛАН. Кол-во "старых" клиентов с звонками от этого сотрудника в текущем месяце на текущий момент',
	})
	callsClientsFDMPlan: number | null;

	@ApiProperty({
		description:
			'ПЛАН. Кол-во "новых" клиентов с реализациями в текущем месяце на текущий момент',
	})
	realizationClientsNewPlan: number | null;

	@ApiProperty({ description: 'ПЛАН. Сумма реализаций по "новым" клиентам' })
	realizationClientsNewSumPlan: number | null;

	@ApiProperty({
		description:
			'ПЛАН. Сумма общего увелечения потенциала всех (и убывших) клиентов менеджера на данный момент',
	})
	potentialPositivePlan: number | null;

	@ApiProperty({
		description:
			'ПЛАН. Сумма общего уменьшения потенциала всех (и убывших) клиентов менеджера на данный момент',
	})
	potentialNegativePlan: number | null;

	@ApiProperty({ description: 'ПЛАН. Сумма всех потенциалов "старых" клиентов' })
	potentialFDMPlan: number | null;

	@ApiProperty({ description: 'ПЛАН. Сумма всех потенциалов "текущих" клиентов' })
	potentialNowPlan: number | null;

	@ApiProperty({ description: 'ПЛАН. Разница потенциалов с начала месяц. Текущие - старые' })
	potentialDiffPlan: number | null;

	@ApiProperty({
		description: 'ПЛАН. Количество текущих клиентов с незаполненной на 100% карточкой',
	})
	clientsNowUnfilledPlan: number | null;

	@ApiProperty({
		description:
			'ПЛАН. Процент соответствия потенциалов к суммам реализаций по "текущим" клиентам',
	})
	potentialFillPlan: number | null;

	@ApiProperty({ description: 'ПЛАН. Процент наценки по реализациям по "текущим" клиентам' })
	marginPlan: number | null;

	@ApiProperty({ description: 'ПЛАН суммы реализаций' })
	plan: number | null;

	@ApiProperty({
		description: 'ЭТО ПЛОХО',
	})
	callsOff: number | null;
	@ApiProperty({
		description: 'ЭТО ПЛОХО',
	})
	fillsOff: number | null;
	@ApiProperty({
		description: 'ЭТО ПЛОХО',
	})
	sellsOff: number | null;
}
