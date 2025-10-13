import { Body, Controller, Post, HttpStatus, Res, Logger } from '@nestjs/common';
import { EventDto } from './dto/event.dto';
import { EventService } from '../../../event/event.service';
import { EventSwagger } from './swagger/event.swagger';
import { EventSubject } from '../../../event/event-subject.enum';

@EventSwagger.controller()
@Controller('event')
export class EventController {
	private readonly logger = new Logger(EventController.name);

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
		this.logger.log(
			`Received 'ka' event from 1C. Original data structure: ${JSON.stringify(Object.keys(data))}`,
		);

		// 1С может отправить как напрямую { items: [...] },
		// так и обернутым в jobData: { jobData: { payload: { params: { items: [...] } } } }
		// Распаковываем до чистого payload
		let payload = data;

		if (data?.jobData?.payload?.params?.items) {
			// Старый формат от 1С - извлекаем items
			this.logger.log(
				'Detected old 1C format (jobData.payload.params.items), extracting items...',
			);
			payload = { items: data.jobData.payload.params.items };
		} else if (data?.params?.items) {
			// Промежуточный формат
			this.logger.log('Detected intermediate 1C format (params.items), extracting items...');
			payload = { items: data.params.items };
		} else if (data?.items) {
			// Новый формат
			this.logger.log('Detected new 1C format (items directly)');
		} else {
			this.logger.warn('Unknown 1C format, using data as is');
		}

		const eventDto: EventDto = {
			domain: EventSubject.OneS,
			type: 'ka',
			payload: payload,
		};

		const result = await this.eventService.processOneSEvent(eventDto);
		res.status(HttpStatus.OK).json({
			result: result,
		});
	}
}
