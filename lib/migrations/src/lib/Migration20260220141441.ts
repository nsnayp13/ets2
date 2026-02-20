import { Migration } from '@mikro-orm/migrations';

export class Migration20260220141441 extends Migration {
	override async up(): Promise<void> {
		// Добавляем колонку filepath в таблицу refund_brand_documents
		// Колонка нужна для хранения относительного пути к файлу
		this.addSql(
			`ALTER TABLE "public"."refund_brand_documents" ADD COLUMN IF NOT EXISTS "filepath" varchar(500) NULL;`,
		);
	}

	override async down(): Promise<void> {
		// Удаляем колонку при откате миграции
		this.addSql(`ALTER TABLE "public"."refund_brand_documents" DROP COLUMN IF EXISTS "filepath";`);
	}
}
