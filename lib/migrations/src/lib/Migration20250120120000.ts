import { Migration } from '@mikro-orm/migrations';

export class Migration20250120120000 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`alter table "public"."price_list_upload" add column "filepath" varchar(1000) null, add column "error_message" text null;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(
			`alter table "public"."price_list_upload" drop column "filepath", drop column "error_message";`,
		);
	}
}





