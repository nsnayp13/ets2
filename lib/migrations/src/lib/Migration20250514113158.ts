import { Migration } from '@mikro-orm/migrations';

export class Migration20250514113158 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`alter table "mngr"."user" add column "email" varchar(100) null, add column "phone_work" varchar(30) null, add column "show_in_list_manager" boolean not null default false, add column "show_in_monitor" boolean not null default false;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(
			`alter table "mngr"."user" drop column "email", drop column "phone_work", drop column "show_in_list_manager", drop column "show_in_monitor";`,
		);
	}
}
