import { Body, Controller, Post, HttpStatus, Res } from '@nestjs/common';
import { EventDto } from './dto/event.dto';
import { EventService } from '../../../event/event.service';
import { EventSwagger } from './swagger/event.swagger';
import { EventSubject } from '../../../event/event-subject.enum';

@EventSwagger.controller()
@Controller('event')
export class EventController {
	constructor(private readonly eventService: EventService) {}

	@EventSwagger.catch()
	@Post('catch')
	async catch(@Body() eventDto: EventDto, @Res() res) {
		const result = await this.eventService.processEvent(eventDto);
		res.status(HttpStatus.CREATED).json(result);
	}

	@EventSwagger.megafon()
	@Post('megafon')
	async megafon(@Body() data: any, @Res() res) {
		if (data?.cmd === 'history') {
			const eventDto: EventDto = {
				domain: EventSubject.Call,
				type: 'megafon',
				payload: data,
			};
			return this.eventService.processCallEvent(eventDto);
		} else {
			res.status(HttpStatus.NO_CONTENT).json({ status: 'ignored' });
		}
	}

	@EventSwagger.asterisk()
	@Post('asterisk')
	async asterisk(@Body() data: any) {
		const eventDto: EventDto = {
			domain: EventSubject.Call,
			type: 'asterisk',
			payload: data,
		};
		return this.eventService.processCallEvent(eventDto);
	}

	@Post('ka')
	async ka(@Body() data: any, @Res() res) {
		const eventDto: EventDto = {
			domain: EventSubject.OneS,
			type: 'ka',
			payload: data,
		};

		const result = await this.eventService.processOneSEvent(eventDto);
		res.status(HttpStatus.OK).json({
			result: result,
		});
	}
}
