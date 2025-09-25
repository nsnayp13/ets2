import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { UserCreateInterface, UserUpdateInterface } from './user.interface';
import { UserEntity } from './user.entity';
import { MikroORM } from '@mikro-orm/core';
import { ClientRepository } from '../client/client.repository';
import { AccountEntity } from '../account/account.entity';

@Injectable()
export class UserService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,

		private readonly clientRepo: ClientRepository,
		private readonly orm: MikroORM,
	) {}

	getRepo() {
		return this.userRepo;
	}

	async findUserResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.clientRepo.findClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	async findAll(): Promise<UserEntity[]> {
		return this.userRepo.findAll();
	}

	async findOne(id: number): Promise<UserEntity> {
		return this.userRepo.findOne(id);
	}

	async create(dto: UserCreateInterface): Promise<UserEntity> {
		const user = this.userRepo.create({
			name: dto.name,
			lastName: dto.lastName,
			active: dto.active,
		});
		await this.em.persistAndFlush(user);
		return user;
	}

	// eslint-disable-next-line unused-imports/no-unused-vars
	async update(id: number, dto: UserUpdateInterface): Promise<UserEntity> {
		const user = await this.findOne(id);
		if (!user) {
			throw new NotFoundException(`user with id ${id} not found`);
		}
		await this.em.persistAndFlush(user);
		return user;
	}

	async delete(id: number): Promise<boolean> {
		const user = await this.findOne(id);
		if (!user) {
			throw new NotFoundException(`user with id ${id} not found`);
		}
		await this.em.removeAndFlush(user);
		return true;
	}
}
