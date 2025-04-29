import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { UserCreateDto, UserUpdateDto } from './user.dto';
import { UserEntity } from './user.entity';
import { MikroORM } from '@mikro-orm/core';

@Injectable()
export class UserService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
		private readonly orm: MikroORM,
	) {}

	getRepo() {
		return this.userRepo;
	}

	async findAll(): Promise<UserEntity[]> {
		return this.userRepo.findAll();
	}

	async findAllMidW(): Promise<UserEntity[]> {
		const em = this.orm.em.fork(); // Создаём новый EntityManager для текущего запроса

		console.log('em.find findAllMidW', await em.find(UserEntity, {}));
		// console.log('em.find findAllMidW', UserEntity);
		return em.find(UserEntity, {});
	}

	async findOne(id: number): Promise<UserEntity> {
		return this.userRepo.findOne(id);
	}

	async create(dto: UserCreateDto): Promise<UserEntity> {
		const user = this.userRepo.create({
			name: dto.name,
			lastName: dto.lastName,
			active: dto.active,
		});
		await this.em.persistAndFlush(user);
		return user;
	}

	async update(id: number, dto: UserUpdateDto): Promise<UserEntity> {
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
