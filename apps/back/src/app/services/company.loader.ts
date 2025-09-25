import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { CompanyService, CompanyEntity } from '@ets/service';
import { CompanyListModel } from '../api/clients/model/company.model';

@Injectable()
export class CompanyLoader {
	private readonly loader: DataLoader<number, CompanyListModel | null>;

	constructor(private readonly companyService: CompanyService) {
		this.loader = new DataLoader<number, CompanyListModel | null>(async keys => {
			const ids = Array.from(new Set(keys));
			const companies = await this.companyService.findByIds(ids);
			const map = new Map<number, CompanyEntity>(companies.map(c => [c.id, c]));
			return keys.map(id => {
				const c = map.get(id) || null;
				return c ? { id: c.id, name: c.name } : null;
			});
		});
	}

	load(id: number) {
		return this.loader.load(id);
	}

	loadMany(ids: number[]) {
		return this.loader.loadMany(ids);
	}
}
