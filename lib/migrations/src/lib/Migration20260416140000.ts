import { Migration } from '@mikro-orm/migrations';

/**
 * Реализация и флаг «везти на склад» — отдельные поля, не jsonb bitrix.
 */
export class Migration20260416140000 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`ALTER TABLE "public"."refund_request" ADD COLUMN IF NOT EXISTS "realization_id" bigint NULL;`,
		);
		this.addSql(
			`ALTER TABLE "public"."refund_request" ADD COLUMN IF NOT EXISTS "deliver_to_warehouse" boolean NULL;`,
		);

		this.addSql(`
			UPDATE "public"."refund_request"
			SET "realization_id" = (NULLIF(trim(bitrix->>'realizationId'), ''))::bigint
			WHERE bitrix IS NOT NULL
				AND bitrix ? 'realizationId'
				AND (bitrix->>'realizationId') ~ '^[0-9]+$';
		`);

		this.addSql(`
			UPDATE "public"."refund_request"
			SET "deliver_to_warehouse" = (bitrix->>'deliverToWarehouse')::boolean
			WHERE bitrix IS NOT NULL
				AND bitrix ? 'deliverToWarehouse';
		`);

		this.addSql(`
			UPDATE "public"."refund_request" r
			SET "realization_id" = NULL
			WHERE r."realization_id" IS NOT NULL
				AND NOT EXISTS (
					SELECT 1 FROM "ordr"."realization" x WHERE x."id" = r."realization_id"
				);
		`);

		this.addSql(`
			ALTER TABLE "public"."refund_request"
			ADD CONSTRAINT "refund_request_realization_id_fk"
			FOREIGN KEY ("realization_id") REFERENCES "ordr"."realization" ("id")
			ON UPDATE CASCADE ON DELETE SET NULL;
		`);

		this.addSql(`
			UPDATE "public"."refund_request"
			SET bitrix = bitrix - 'realizationId' - 'deliverToWarehouse'
			WHERE bitrix IS NOT NULL;
		`);

		this.addSql(`
			UPDATE "public"."refund_request"
			SET bitrix = NULL
			WHERE bitrix = '{}'::jsonb;
		`);
	}

	override async down(): Promise<void> {
		this.addSql(
			`ALTER TABLE "public"."refund_request" DROP CONSTRAINT IF EXISTS "refund_request_realization_id_fk";`,
		);
		this.addSql(
			`ALTER TABLE "public"."refund_request" DROP COLUMN IF EXISTS "realization_id";`,
		);
		this.addSql(
			`ALTER TABLE "public"."refund_request" DROP COLUMN IF EXISTS "deliver_to_warehouse";`,
		);
	}
}
