import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { ClientService } from '../service/client/client.service';
import { ClientResponsibleReportResponseDto } from '../service/client/client-responsible-report/client-responsible-report-response.dto';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { ClientResponsibleMonthHistoryService } from '../service/client/client-responsible-report/client-responsible-month-history.service';

@ApiTags('client')
@Controller('client')
export class ClientController {
	constructor(
		private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
	) {}

	@ApiResponse({
		status: 200,
		description:
			'Основные показатели менеджеров помесячно. В ответе клиенты: "Новые" (New) - клиенты за которых сотрудник стал ответственнен с 1 числа текущего месяца на текущий момент. "Старые" (FDM) - клиенты за которых сотрудник был ответственнен на 1 число текущего месяца. "Текущие" (Now) - клиенты за которых сотрудник ответственнен на текущий момент. Данные закешированы на 1 час',
		type: ClientResponsibleReportResponseDto,
		isArray: true,
	})
	// @CacheTTL(1000 * 60 * 30)
	// @UseInterceptors(CacheInterceptor)
	@Get('reportResponsible')
	async test(): Promise<ClientResponsibleReportResponseDto[]> {
		return this.clientResponsibleMonthHistoryService.report();
	}
}
