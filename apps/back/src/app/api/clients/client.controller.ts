import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ClientResponsibleMonthHistoryService, ClientService } from '@ets/service';
import { ClientFilterDto } from './dto/client-filter.dto';
import { UpdateClientResponsibleDto } from './dto/update-client-responsible.dto';
import { ClientResponsibleReportResponseDto } from './dto/client-responsible-report-response.dto';
import { ClientSwagger } from './swagger/client.swagger';

@ClientSwagger.controller()
@Controller('client')
export class ClientController {
	constructor(
		private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
		private clientService: ClientService,
	) {}

	@ClientSwagger.reportResponsible()
	@Get('reportResponsible')
	async reportResponsible(
		@Query() query: { period: Date },
	): Promise<ClientResponsibleReportResponseDto[]> {
		// console.log(period);
		return this.clientResponsibleMonthHistoryService.report(query.period);
	}

	@ClientSwagger.updateClientReport()
	@Put('reportResponsible/:id')
	updateClientReport(@Param('id') id: number, @Body() updateDto: UpdateClientResponsibleDto) {
		return this.clientResponsibleMonthHistoryService.update(id, updateDto);
	}

	@ClientSwagger.filter()
	@Post('filter')
	async filter(@Body() filter: ClientFilterDto): Promise<any> {
		return await this.clientService.filter(filter);
	}
}
