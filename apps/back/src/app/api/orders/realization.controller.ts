import { Body, Controller, Post } from '@nestjs/common';
import { RealizationService } from '@ets/service';
import { RealizationSummaryFilterDto } from './dto/realization-summary-filter.dto';
import { RealizationFilterDto } from './dto/realization-filter.dto';
import { RealizationSwagger } from './swagger/realization.swagger';

@RealizationSwagger.controller()
@Controller('realization')
export class RealizationController {
	constructor(private realizationService: RealizationService) {}

	@RealizationSwagger.filter()
	@Post('filter')
	async filter(@Body() filter: RealizationFilterDto): Promise<any> {
		return await this.realizationService.filter(filter);
	}

	@RealizationSwagger.summary()
	@Post('summary')
	async filter2(@Body() filter: RealizationSummaryFilterDto): Promise<any> {
		return await this.realizationService.summary(filter);
	}
}
