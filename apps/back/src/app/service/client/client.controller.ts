import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ClientResponsibleReportResponseDto } from './client-responsible-report/client-responsible-report-response.dto';
import { ClientResponsibleMonthHistoryService } from './client-responsible-report/client-responsible-month-history.service';
import { ClientService } from './client.service';
import { AvitoService } from '../avito/avito.service';
import { UpdateClientResponsibleDto } from './client-responsible-report/update-client-responsible.dto';
import { ContractorFilterDto } from './contractor/contractor-filter.dto';
import { ClientFilterDto } from './client-filter.dto';

@ApiTags('Client')
@Controller('client')
export class ClientController {
	constructor(
		private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
		private clientService: ClientService,
		private avitoService: AvitoService,
	) {}

	@ApiResponse({
		status: 200,
		description:
			'Основные показатели менеджеров помесячно. В ответе клиенты: "Новые" (New) - клиенты за которых сотрудник стал ответственнен с 1 числа текущего месяца на текущий момент. "Старые" (FDM) - клиенты за которых сотрудник был ответственнен на 1 число текущего месяца. "Текущие" (Now) - клиенты за которых сотрудник ответственнен на текущий момент. Данные закешированы на 1 час',
		type: ClientResponsibleReportResponseDto,
		isArray: true,
	})
	@ApiQuery({
		name: 'period',
		example: '2025-02-01',
		required: false,
		type: Date,
		description: 'Первое число месяца',
	})
	// @CacheTTL(1000 * 60 * 30)
	// @UseInterceptors(CacheInterceptor)
	@Get('reportResponsible')
	async reportResponsible(
		@Query() query: { period: Date },
	): Promise<ClientResponsibleReportResponseDto[]> {
		// console.log(period);
		return this.clientResponsibleMonthHistoryService.report(query.period);
	}

	@Put('reportResponsible/:id')
	@ApiOperation({ summary: 'Обновить плановые показатели' })
	updateClientReport(@Param('id') id: number, @Body() updateDto: UpdateClientResponsibleDto) {
		return this.clientResponsibleMonthHistoryService.update(id, updateDto);
	}

	@ApiResponse({
		status: 200,
		description: 'filter',
		schema: {
			type: 'object',
			additionalProperties: true,
		},
	})
	@Post('filter')
	async filter(@Body() filter: ClientFilterDto): Promise<any> {
		return await this.clientService.filter(filter);
	}

	@Get('test')
	async test() {
		await this.avitoService.uploadFile();
		return 'GOOD';
	}

	@Get('test2')
	async test2() {
		await this.avitoService.loadFile();

		return 'GOOD';
	}

	@Get('test3')
	async test3() {
		await this.avitoService.avitoCheckLoad();
		return 'GOOD';
	}
}
