import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class AppService {
	constructor(@InjectQueue('TELEGRAM') private queue: Queue) {}

	async sendMessageToTg() {
		return await this.queue.add(
			'sendMessage',
			{ message: 'Привет пиздюк' },
			{ removeOnComplete: true },
		);
	}
}
