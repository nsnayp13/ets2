import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post } from '@nestjs/common';
import { RealizationService } from './realization.service';
import { RealizationFilterDto } from './realization-filter.dto';
import { RealizationSummaryFilterDto } from './realization-summary-filter.dto';

@ApiTags('Realization')
@Controller('realization')
export class RealizationController {
	constructor(private realizationService: RealizationService) {}

	@ApiResponse({
		status: 200,
		description: 'filter',
		schema: {
			type: 'object',
			additionalProperties: true,
		},
	})
	@Post('filter')
	async filter(@Body() filter: RealizationFilterDto): Promise<any> {
		return await this.realizationService.filter(filter);
	}

	@ApiResponse({
		status: 200,
		description: 'filter',
		schema: {
			type: 'object',
			additionalProperties: true,
		},
	})
	@Post('summary')
	async filter2(@Body() filter: RealizationSummaryFilterDto): Promise<any> {
		return await this.realizationService.summary(filter);
	}
}
