import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CreateRequestContext, EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { ClientEntity } from '../entity/client.entity';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-month-history.entity';

@Injectable()
export class ClientResponsibleMonthHistoryService {
	constructor(
		private em: EntityManager,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
	) {}

	@Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
	@CreateRequestContext()
	async getData() {
		const clients = await this.clientRepo.findAll();
		const period = new Date();
		period.setMonth(period.getHours() + 3);
		//const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		for await (const client of clients) {
			const model = new ClientResponsibleMonthHistoryEntity();
			model.client = client;
			model.user = client.responsible;
			model.period = period;
			model.potential = client.potential;
			this.em.persist(model);
		}
		await this.em.flush();
	}
}
