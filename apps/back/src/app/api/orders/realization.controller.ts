import { Body, Controller, Post } from '@nestjs/common';
import {
	RealizationService,
	RealizationFilterDto,
	RealizationSummaryFilterDto,
} from '@ets/service';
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
