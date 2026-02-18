import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { RefundDocumentEntity } from './refund-document.entity';
import { UserEntity } from '../user/user.entity';

@Injectable()
export class RefundDocumentService {
	constructor(private readonly em: EntityManager) {}

	async findAll(userId?: number): Promise<RefundDocumentEntity[]> {
		const filter: any = {};
		if (userId) {
			filter.user = userId;
		}

		return this.em.find(RefundDocumentEntity, filter, {
			populate: ['user'],
			orderBy: { dateCreate: 'DESC' },
		});
	}

	async create(
		userId: number | null,
		fileName: string,
		filePath: string,
		description?: string,
	): Promise<RefundDocumentEntity> {
		const entity = new RefundDocumentEntity();
		entity.fileName = fileName;
		entity.filePath = filePath;
		entity.description = description;
		entity.dateCreate = new Date();

		if (userId) {
			entity.user = this.em.getReference(UserEntity, userId);
		}

		await this.em.persistAndFlush(entity);
		return entity;
	}

	async delete(id: number): Promise<boolean> {
		const entity = await this.em.findOne(RefundDocumentEntity, id as any);
		if (!entity) {
			return false;
		}

		await this.em.removeAndFlush(entity);
		return true;
	}
}
