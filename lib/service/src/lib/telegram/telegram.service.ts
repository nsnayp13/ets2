import { Injectable } from '@nestjs/common';
import { Telegraf } from 'telegraf';

@Injectable()
export class TelegramService {
	public readonly bot: Telegraf;

	constructor(private readonly _bot: Telegraf) {
		this.bot = _bot;
	}
}
