import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { RefundBrandDocumentEntity } from './refund-brand-document.entity';
import { RefundBrandResponsibleEntity } from './refund-brand-responsible.entity';

/** Результат сырого запроса документов (поддержка разных имён колонок в БД) */
export interface RefundBrandDocumentRow {
	id: number;
	refundBrandResponsibleId: number;
	fileName: string;
	filePath: string | null;
}

@Injectable()
export class RefundBrandDocumentService {
	constructor(private readonly em: EntityManager) {}

	/** Чтение документов сырым запросом — маппинг в коде под любые имена колонок в БД */
	async findAllRaw(refundBrandResponsibleId?: number): Promise<RefundBrandDocumentRow[]> {
		const conn = this.em.getConnection();
		const where = refundBrandResponsibleId != null ? 'WHERE refund_brand_responsible = ?' : '';
		const params = refundBrandResponsibleId != null ? [refundBrandResponsibleId] : [];
		const rows = (await conn.execute(
			`SELECT * FROM public.refund_brand_documents ${where} ORDER BY id DESC`,
			params,
		)) as Record<string, unknown>[];
		return rows.map(r => {
			const fileName = String(r.file_name ?? r.filename ?? '');
			const explicitPath =
				r.file_path != null || r.filepath != null
					? String(r.file_path ?? r.filepath).trim()
					: '';
			/**
			 * Легаси siteapi: только `filename` + `ext`, файлы на диске `public/refund_docs/`
			 * (см. siteapi `RefundService::$uploadDir`, `RefundBrandDocuments` без колонки filepath).
			 */
			let filePath: string | null = explicitPath || null;
			if (!filePath && fileName) {
				let base = fileName.trim();
				const extRaw = r.ext != null ? String(r.ext).trim() : '';
				if (extRaw && !/\.[a-zA-Z0-9]{1,8}$/.test(base)) {
					base = base + (extRaw.startsWith('.') ? extRaw : `.${extRaw}`);
				}
				filePath = `public/refund_docs/${base}`;
			}
			return {
				id: Number(r.id),
				refundBrandResponsibleId: Number(
					r.refund_brand_responsible ?? r.refund_brand_responsible_id,
				),
				fileName,
				filePath,
			};
		});
	}

	async findAll(refundBrandResponsibleId?: number): Promise<RefundBrandDocumentEntity[]> {
		const filter: any = {};
		if (refundBrandResponsibleId != null) {
			filter.refundBrandResponsible = refundBrandResponsibleId;
		}

		return this.em.find(RefundBrandDocumentEntity, filter, {
			populate: ['refundBrandResponsible'],
			orderBy: { id: 'DESC' },
		});
	}

	async create(
		refundBrandResponsibleId: number,
		fileName: string,
		filePath: string,
	): Promise<RefundBrandDocumentEntity> {
		const entity = new RefundBrandDocumentEntity();
		entity.refundBrandResponsible = this.em.getReference(
			RefundBrandResponsibleEntity,
			refundBrandResponsibleId,
		);
		entity.fileName = fileName;
		entity.filePath = filePath;

		await this.em.persistAndFlush(entity);
		return entity;
	}

	async delete(id: number): Promise<boolean> {
		const entity = await this.em.findOne(RefundBrandDocumentEntity, id as any);
		if (!entity) {
			return false;
		}

		await this.em.removeAndFlush(entity);
		return true;
	}
}
