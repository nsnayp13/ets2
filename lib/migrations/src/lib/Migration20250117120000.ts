import { Migration } from '@mikro-orm/migrations';

/**
 * Миграция для добавления недостающих компонентов в таблицу membership.component
 * 
 * Добавляет компоненты:
 * - Доступ к настройке ответственных за возвраты по качеству
 * - Смена ответственного за подразделение
 */
export class Migration20250117120000 extends Migration {
	override async up(): Promise<void> {
		// Добавляем компонент "Доступ к настройке ответственных за возвраты по качеству"
		this.addSql(`
			INSERT INTO "membership"."component" ("name", "title", "module_id")
			SELECT 
				'access_refund_quality_responsible' as "name",
				'Доступ к настройке ответственных за возвраты по качеству' as "title",
				5 as "module_id"
			WHERE NOT EXISTS (
				SELECT 1 FROM "membership"."component" 
				WHERE "title" = 'Доступ к настройке ответственных за возвраты по качеству'
			);
		`);

		// Добавляем компонент "Смена ответственного за подразделение"
		this.addSql(`
			INSERT INTO "membership"."component" ("name", "title", "module_id")
			SELECT 
				'change_department_responsible' as "name",
				'Смена ответственного за подразделение' as "title",
				5 as "module_id"
			WHERE NOT EXISTS (
				SELECT 1 FROM "membership"."component" 
				WHERE "title" = 'Смена ответственного за подразделение'
			);
		`);
	}

	override async down(): Promise<void> {
		// Удаляем добавленные компоненты
		this.addSql(`
			DELETE FROM "membership"."component" 
			WHERE "title" IN (
				'Доступ к настройке ответственных за возвраты по качеству',
				'Смена ответственного за подразделение'
			)
			AND "module_id" = 5;
		`);
	}
}

