import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ClientEntity } from '../../entity/client.entity';
import { ClientStatDayEntity } from './client-stat-day.entity';

@Injectable()
export class ClientStatService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(ClientStatDayEntity)
		private readonly statRepo: EntityRepository<ClientStatDayEntity>,
	) {}

	async addHitStat(client: ClientEntity, date: Date, price: number): Promise<boolean> {
		const statRow = await this.getOrCreateStatRow(client, date);
		statRow.hitsUniqNalPriceFast = (
			parseFloat(statRow.hitsUniqNalPriceFast || '0') + price
		).toString();
		await this.em.persistAndFlush(statRow);
		return true;
	}

	private async getOrCreateStatRow(
		client: ClientEntity,
		date: Date,
	): Promise<ClientStatDayEntity> {
		let row = await this.statRepo.findOne({ period: date, companyDepartment: client });
		if (!row) {
			row = this.statRepo.create({ companyDepartment: client, period: date });
		}
		return row;
	}
}
