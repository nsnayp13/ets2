import { Controller, Get, Query } from '@nestjs/common';
import { PeriodService } from '@ets/service';
import { WorkTimeSwagger } from './swagger/work-time.swagger';

@WorkTimeSwagger.controller()
@Controller('worktime')
export class WorkTimeController {
	constructor(private readonly periodService: PeriodService) {}

	@WorkTimeSwagger.addWorkingMinutes()
	@Get('addMinutes')
	async addWorkingMinutes(
		@Query('minutes') minutes: number,
		@Query('startDate') startDate?: string,
		@Query('timezone') timezone?: number,
	): Promise<Date> {
		// Парсим startDate если она передана
		const date = startDate ? new Date(startDate) : new Date();
		console.log(date, minutes, timezone);
		const r = this.periodService.addWorkingMinutes(minutes, date, timezone);
		console.log(r);
		return r;
	}
}
