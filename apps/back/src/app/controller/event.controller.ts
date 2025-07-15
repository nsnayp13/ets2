import { Body, Controller, Post, HttpStatus, Res } from '@nestjs/common';
import { ApiTags, ApiBody, ApiResponse } from '@nestjs/swagger';
import { EventDto, EventSubject } from '@ets/service';
import { EventService } from '../event/event.service';

@ApiTags('events')
@Controller('event')
export class EventController {
	constructor(private readonly eventService: EventService) {}

	@ApiResponse({
		status: 201,
		description: 'Событие успешно обработано',
		type: EventDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Ошибка валидации данных',
	})
	@ApiBody({
		type: EventDto,
		description: 'Данные события для обработки',
	})
	@Post('catch')
	async catch(@Body() eventDto: EventDto, @Res() res) {
		const result = await this.eventService.processEvent(eventDto);
		res.status(HttpStatus.CREATED).json(result);
	}

	@Post('megafon')
	async megafon(@Body() data: any, @Res() res) {
		if (data?.cmd === 'history') {
			const eventDto: EventDto = {
				domain: EventSubject.Call,
				type: 'megafon',
				payload: data,
			};
			await this.eventService.processCallEvent(eventDto);
			res.status(HttpStatus.CREATED).json({ status: 'ok' });
		} else {
			res.status(HttpStatus.NO_CONTENT).json({ status: 'ignored' });
		}
	}

	@Post('asterisk')
	async asterisk(@Body() data: any, @Res() res) {
		const eventDto: EventDto = {
			domain: EventSubject.Call,
			type: 'asterisk',
			payload: data,
		};
		await this.eventService.processCallEvent(eventDto);
		res.status(HttpStatus.CREATED).json({ status: 'ok' });
	}
}
