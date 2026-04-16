import { Migration } from '@mikro-orm/migrations';

export class Migration20260416120000 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`ALTER TABLE "public"."refund_brand_responsible" ADD COLUMN IF NOT EXISTS "file_ids" int[] NULL;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(
			`ALTER TABLE "public"."refund_brand_responsible" DROP COLUMN IF EXISTS "file_ids";`,
		);
	}
}
