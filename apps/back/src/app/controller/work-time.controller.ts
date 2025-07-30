import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PeriodService } from '@ets/service';

@ApiTags('WorkTime')
@Controller('worktime')
export class WorkTimeController {
	constructor(private readonly periodService: PeriodService) {}

	@ApiOperation({
		summary: 'Добавить рабочие минуты к дате',
		description:
			'Добавляет указанное количество рабочих минут к дате с учетом рабочих дней, праздников и часовых поясов',
	})
	@ApiQuery({
		name: 'minutes',
		required: true,
		type: Number,
		description: 'Количество рабочих минут для добавления',
		example: 10,
	})
	@ApiQuery({
		name: 'startDate',
		required: false,
		type: String,
		description:
			'Начальная дата в формате UTC (ISO 8601). Если не указана, используется текущая дата',
		example: '2025-07-30T17:00:00.000Z',
	})
	@ApiQuery({
		name: 'timezone',
		required: false,
		type: String,
		description:
			'Часовой пояс в формате смещения (например, 10 для UTC+10) или строки (например, Asia/Vladivostok). Если не указан, используется московское время',
		example: 10,
	})
	@ApiResponse({
		status: 200,
		description: 'Дата с добавленными рабочими минутами в московском времени',
		schema: {
			type: 'string',
			format: 'date-time',
			example: '2025-07-31T02:10:00.000Z',
		},
	})
	@Get('addMinutes')
	async addWorkingMinutes(
		@Query('minutes') minutes: number,
		@Query('startDate') startDate?: string,
		@Query('timezone') timezone?: string | number,
	): Promise<Date> {
		// Парсим startDate если она передана
		const date = startDate ? new Date(startDate) : new Date();

		// Парсим timezone если он передан как строка числа
		let parsedTimezone: string | number | undefined = timezone;
		if (typeof timezone === 'string' && !isNaN(Number(timezone))) {
			parsedTimezone = Number(timezone);
		}

		return this.periodService.addWorkingMinutes(minutes, date, parsedTimezone);
	}
}
