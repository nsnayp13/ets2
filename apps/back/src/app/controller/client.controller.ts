import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { ClientService } from '../service/client/client.service';
import { ClientResponsibleReportResponse } from '../service/client/clientResponsibleReportResponse.dto';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';

@ApiTags('client')
@Controller('client')
export class ClientController {
	constructor(private clientService: ClientService) {}

	@ApiResponse({
		status: 200,
		description:
			'В ответе клиенты: "Новые" (New) - клиенты за которых сотрудник стал ответственнен с 1 числа текущего месяца на текущий момент. "Старые" (FDM) - клиенты за которых сотрудник был ответственнен на 1 число текущего месяца. "Текущие" (Now) - клиенты за которых сотрудник ответственнен на текущий момент. Данные закешированы на 1 час',
		type: ClientResponsibleReportResponse,
		isArray: true,
	})
	@CacheTTL(1000 * 100)
	@UseInterceptors(CacheInterceptor)
	@Get('reportResponsible')
	async test(): Promise<ClientResponsibleReportResponse[]> {
		return this.clientService.clientResponsibleReport();
	}
}
