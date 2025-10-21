import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { ClientResponsibleMonthHistoryService } from '@ets/service';
import { UpdateClientResponsibleDto } from './dto/update-client-responsible.dto';
import { ClientResponsibleReportResponseDto } from './dto/client-responsible-report-response.dto';
import { ClientSwagger } from './swagger/client.swagger';

@ClientSwagger.controller()
@Controller('client')
export class ClientController {
	constructor(
		private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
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
}
