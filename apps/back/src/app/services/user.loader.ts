import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { UserService, UserFieldsType } from '@ets/service';
import { UserOutput } from '../api/users/model/user.output';
import { UserOutputMapper } from '../api/users/mappers/user-output.mapper';

@Injectable()
export class UserLoader {
	private readonly loader: DataLoader<number, UserOutput | null>;

	constructor(
		private readonly userService: UserService,
		private readonly userOutputMapper: UserOutputMapper,
	) {
		this.loader = new DataLoader<number, UserOutput | null>(async keys => {
			const ids = Array.from(new Set(keys));
			const usersFields = await Promise.all(ids.map(id => this.userService.findOne(id)));
			const map = new Map<number, UserFieldsType>(
				usersFields.filter(Boolean).map(u => [u.id, u as UserFieldsType]),
			);
			return keys.map(id => {
				const fields = map.get(id);
				return fields ? this.userOutputMapper.fieldsToOutput(fields) : null;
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
