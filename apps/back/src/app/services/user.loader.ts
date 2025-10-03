import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { UserService, UserEntity } from '@ets/service';
import { UserOutput } from '../api/users/model/user.output';

@Injectable()
export class UserLoader {
	private readonly loader: DataLoader<number, UserOutput | null>;

	constructor(private readonly userService: UserService) {
		this.loader = new DataLoader<number, UserOutput | null>(async keys => {
			const ids = Array.from(new Set(keys));
			const users = await Promise.all(ids.map(id => this.userService.findOne(id)));
			const map = new Map<number, UserEntity>(
				users.filter(Boolean).map(u => [u.id, u as UserEntity]),
			);
			return keys.map(id => {
				const u = map.get(id) || null;
				return u
					? {
							id: u.id,
							name: u.name || undefined,
							secondName: u.secondName || undefined,
							lastName: u.lastName || undefined,
							active: u.active ?? undefined,
							departmentId: (u as any).department?.id,
							customerId: (u as any).customer?.id,
							partnerId: (u as any).partner?.id,
							email: (u as any).email,
							phoneWork: (u as any).phoneWork,
							showInListManager: (u as any).showInListManager,
							showInMonitor: (u as any).showInMonitor,
						}
					: null;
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
