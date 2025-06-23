import { Migration } from '@mikro-orm/migrations';

export class Migration20250206075237 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`create table "lead" ("id" serial primary key, "date_create" timestamptz(6) not null, "utm" text null, "region" text null, "phone" int not null, "user_id" int not null, "description" text null, "status" text null);`,
		);

		this.addSql(
			`alter table "lead" add constraint "lead_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(`drop table if exists "lead" cascade;`);
	}
}
