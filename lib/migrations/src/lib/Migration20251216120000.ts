import { Migration } from '@mikro-orm/migrations';

export class Migration20251216120000 extends Migration {
	override async up(): Promise<void> {
		// Create enum types
		this.addSql(`
			CREATE TYPE public.offer_request_status AS ENUM ('draft', 'active', 'completed', 'cancelled');
		`);

		this.addSql(`
			CREATE TYPE public.message_role AS ENUM ('user', 'assistant');
		`);

		this.addSql(`
			CREATE TYPE public.attachment_type AS ENUM ('none', 'image', 'audio');
		`);

		// Create offer_request table
		this.addSql(`
			CREATE TABLE "public"."offer_request" (
				"id" bigserial PRIMARY KEY,
				"title" varchar(150) NULL,
				"date_create" timestamp(6) NOT NULL DEFAULT now(),
				"date_modified" timestamp(6) NOT NULL DEFAULT now(),
				"account_id" int NOT NULL,
				"user_id" int NOT NULL,
				"basket_id" int NOT NULL,
				"status" public.offer_request_status NOT NULL DEFAULT 'draft'
			);
		`);

		// Create offer_request_item table
		this.addSql(`
			CREATE TABLE "public"."offer_request_item" (
				"id" bigserial PRIMARY KEY,
				"offer_request_id" bigint NOT NULL,
				"product_id" bigint NOT NULL,
				"hit_id" int NOT NULL,
				"quantity" int NOT NULL DEFAULT 1,
				"order" int NOT NULL DEFAULT 0,
				"date_create" timestamp(6) NOT NULL DEFAULT now()
			);
		`);

		// Create offer_request_message table
		this.addSql(`
			CREATE TABLE "public"."offer_request_message" (
				"id" bigserial PRIMARY KEY,
				"offer_request_id" bigint NOT NULL,
				"role" public.message_role NOT NULL,
				"content" text NOT NULL,
				"attachment_type" public.attachment_type NOT NULL DEFAULT 'none',
				"attachment_url" varchar(500) NULL,
				"date_create" timestamp(6) NOT NULL DEFAULT now()
			);
		`);

		// Add foreign keys
		this.addSql(`
			ALTER TABLE "public"."offer_request"
			ADD CONSTRAINT "offer_request_account_id_foreign"
			FOREIGN KEY ("account_id") REFERENCES "cstmr"."customer" ("id") ON UPDATE CASCADE;
		`);

		this.addSql(`
			ALTER TABLE "public"."offer_request"
			ADD CONSTRAINT "offer_request_user_id_foreign"
			FOREIGN KEY ("user_id") REFERENCES "mngr"."user" ("id") ON UPDATE CASCADE;
		`);

		this.addSql(`
			ALTER TABLE "public"."offer_request"
			ADD CONSTRAINT "offer_request_basket_id_foreign"
			FOREIGN KEY ("basket_id") REFERENCES "ordr"."basket" ("id") ON UPDATE CASCADE;
		`);

		this.addSql(`
			ALTER TABLE "public"."offer_request_item"
			ADD CONSTRAINT "offer_request_item_offer_request_id_foreign"
			FOREIGN KEY ("offer_request_id") REFERENCES "public"."offer_request" ("id") ON DELETE CASCADE;
		`);

		this.addSql(`
			ALTER TABLE "public"."offer_request_item"
			ADD CONSTRAINT "offer_request_item_product_id_foreign"
			FOREIGN KEY ("product_id") REFERENCES "prdt"."product" ("id") ON UPDATE CASCADE;
		`);

		this.addSql(`
			ALTER TABLE "public"."offer_request_item"
			ADD CONSTRAINT "offer_request_item_hit_id_foreign"
			FOREIGN KEY ("hit_id") REFERENCES "hstry"."hit" ("id") ON UPDATE CASCADE;
		`);

		this.addSql(`
			ALTER TABLE "public"."offer_request_message"
			ADD CONSTRAINT "offer_request_message_offer_request_id_foreign"
			FOREIGN KEY ("offer_request_id") REFERENCES "public"."offer_request" ("id") ON DELETE CASCADE;
		`);

		// Add indexes
		this.addSql(`
			CREATE INDEX "offer_request_account_id_index" ON "public"."offer_request" ("account_id");
		`);

		this.addSql(`
			CREATE INDEX "offer_request_user_id_index" ON "public"."offer_request" ("user_id");
		`);

		this.addSql(`
			CREATE UNIQUE INDEX "offer_request_basket_id_unique" ON "public"."offer_request" ("basket_id");
		`);

		this.addSql(`
			CREATE INDEX "offer_request_status_index" ON "public"."offer_request" ("status");
		`);

		this.addSql(`
			CREATE INDEX "offer_request_item_offer_request_id_index" ON "public"."offer_request_item" ("offer_request_id");
		`);

		this.addSql(`
			CREATE INDEX "offer_request_item_hit_id_index" ON "public"."offer_request_item" ("hit_id");
		`);

		this.addSql(`
			CREATE INDEX "offer_request_message_offer_request_id_index" ON "public"."offer_request_message" ("offer_request_id");
		`);

		this.addSql(`
			CREATE INDEX "offer_request_message_date_create_index" ON "public"."offer_request_message" ("date_create");
		`);
	}

	override async down(): Promise<void> {
		// Drop tables
		this.addSql(`DROP TABLE IF EXISTS "public"."offer_request_message" CASCADE;`);
		this.addSql(`DROP TABLE IF EXISTS "public"."offer_request_item" CASCADE;`);
		this.addSql(`DROP TABLE IF EXISTS "public"."offer_request" CASCADE;`);

		// Drop enum types
		this.addSql(`DROP TYPE IF EXISTS public.attachment_type;`);
		this.addSql(`DROP TYPE IF EXISTS public.message_role;`);
		this.addSql(`DROP TYPE IF EXISTS public.offer_request_status;`);
	}
}

