import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES } from '@ets/config';
import { Job, Queue } from 'bullmq';
import { numberFormat, OrderEntity } from '@ets/service';
import { ORDER_1C_JOBS } from '../order1c/order1c-jobs.enum';

type OrderCreateEvent = {
	type: 'create';
	domain: 'order';
	payload: {
		id: number;
	};
};

@Processor(BULL_QUEUES.ORDERS)
export class OrderProcessor extends WorkerHost {
	private logger = new Logger(OrderProcessor.name);

	constructor(
		@InjectQueue(BULL_QUEUES.TELEGRAM) private telegramQueue: Queue<Job<any>>,
		@InjectQueue(BULL_QUEUES.ORDERS_1C) private order1cQueue: Queue<Job<any>>,
		private em: EntityManager,
	) {
		super();
	}
	@CreateRequestContext()
	process(job: Job<any>): Promise<any> {
		switch (job.name) {
			case 'ORDER':
				return this.processOrder(job);
			default:
				throw new Error(`Unknown job type: ${job.name}`);
		}
	}

	async processOrder(job: Job<OrderCreateEvent>): Promise<any> {
		const order = await this.em.getRepository(OrderEntity).findOne(
			{ id: job.data.payload.id },
			{
				populate: [
					'account.contractorDefault',
					'account.clientAccount.client.company',
					'account.clientAccount.client.responsible.section.userHead',
					'items.offer.product.product1c',
					'items.offer.priceList.department.warehouse',
				],
			},
		);

		if (!order) {
			this.logger.warn(`Заказ ${job.data.payload.id} не найден, задачи 1С не созданы`);
			return;
		}

		// await this.order1cQueue.add(
		// 	ORDER_1C_JOBS.ORDER_1C_CREATE,
		// 	{ id: job.data.payload.id },
		// 	{
		// 		removeOnComplete: 100,
		// 		attempts: 3,
		// 		backoff: { type: 'fixed', delay: 1000 * 60 },
		// 	},
		// );

		await this.order1cQueue.add(
			ORDER_1C_JOBS.ORDER_1C_PEREHOD_CREATE,
			{ id: job.data.payload.id },
			{
				removeOnComplete: 100,
				attempts: 2,
				backoff: { type: 'fixed', delay: 1000 * 60 },
			},
		);

		// const companyId = Number(
		// 	order.account?.clientAccount?.client?.company?.id ?? order.account?.company?.id ?? 0,
		// );
		// if (companyId === 39402) {
		// 	await this.order1cQueue.add(
		// 		ORDER_1C_JOBS.ORDER_1C_TRANSFER_CREATE,
		// 		{ id: job.data.payload.id },
		// 		{
		// 			removeOnComplete: 100,
		// 			attempts: 2,
		// 			backoff: { type: 'fixed', delay: 1000 * 60 },
		// 		},
		// 	);
		// }

		const receiverIds: Set<number> = new Set();
		const responsible = order.account.clientAccount.client.responsible;
		const company = order.account.clientAccount.client.company;
		const totalSum = order.items.reduce((acc, item) => acc + item.price * item.qty, 0);
		const headUser = responsible?.section?.userHead;

		// receiverIds.add(5);
		receiverIds.add(responsible.id);
		if (headUser) receiverIds.add(headUser.id);

		const link = encodeURI(
			'https://etsgroup.ru/admin/layout/OrderTable?fullScreen=true&componentParams=' +
				JSON.stringify({ server: { id: order.id }, suggestType: 'MONTH3', stateId: 157 }),
		);
		const content = `✅ Заказ на сумму ${numberFormat(totalSum)} ₽ от ${company?.name}${
			responsible ? ', ' + responsible?.lastName + ' ' + responsible?.name : ''
		} \n <a href="${link}">посмотреть детали</a>`;

		for await (const userId of Array.from(receiverIds)) {
			await this.telegramQueue.add(BULL_JOBS_TELEGRAM.TELEGRAM_ORDER_NOTIFICATION, {
				userId,
				content,
			});
		}
	}
}
