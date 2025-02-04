import { ApiProperty, ApiResponse } from '@nestjs/swagger';

@ApiResponse({ description: 'Responsible Report' })
export class ClientResponsibleReportResponse {
	@ApiProperty({ description: 'id пользователя' })
	userId: number;
	@ApiProperty({ description: 'Фамилия Имя пользователя' })
	userFullName: string;

	@ApiProperty({
		description: 'Кол-во клиентов за которое сотрудник ответственен на текущий момент',
	})
	clientsNow: number;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов',
	})
	clientsNew: number;

	@ApiProperty({
		description: 'Кол-во "старых" клиентов',
	})
	clientsFDM: number;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов с установленным потенциалом на текущий момент',
	})
	clientsNewWithPotential: number;

	@ApiProperty({ description: 'Кол-во встреч по "текущим" клиентам этого сотрудника' })
	meetings: number;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов с звонками от этого сотрудника в текущем месяце',
	})
	callsClientsNew: number;

	@ApiProperty({
		description:
			'Кол-во "старых" клиентов с звонками от этого сотрудника в текущем месяце на текущий момент',
	})
	callsClientsFDM: number;

	@ApiProperty({
		description: 'Кол-во "новых" клиентов с реализациями в текущем месяце на текущий момент',
	})
	realizationClientsNew: number;

	@ApiProperty({ description: 'Сумма реализаций по "новым" клиентам' })
	realizationClientsNewSum: number;

	@ApiProperty({
		description:
			'Сумма общего увелечения потенциала всех (и убывших) клиентов менеджера на данный момент',
	})
	potentialPositive: number;

	@ApiProperty({
		description:
			'Сумма общего уменьшения потенциала всех (и убывших) клиентов менеджера на данный момент',
	})
	potentialNegative: number;

	@ApiProperty({ description: 'Сумма всех потенциалов "старых" клиентов' })
	potentialFDM: number;

	@ApiProperty({ description: 'Сумма всех потенциалов "текущих" клиентов' })
	potentialNow: number;

	@ApiProperty({ description: 'Разница потенциалов с начала месяц. Текущие - старые' })
	potentialDiff: number;

	@ApiProperty({ description: 'Количество текущих клиентов с незаполненной на 100% карточкой' })
	clientsNowUnfilled: number;

	@ApiProperty({
		description: 'Процент соответствия потенциалов к суммам реализаций по "текущим" клиентам',
	})
	potentialFill: number;

	@ApiProperty({ description: 'Процент наценки по реализациям по "текущим" клиентам' })
	margin: number;
}
