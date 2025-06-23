import { Migration } from '@mikro-orm/migrations';

export class Migration20250423085156 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`create table "mngr"."user_tg" ("id" serial primary key, "user_id" int not null, "tgid" varchar(255) null, "token" varchar(255) null);`,
		);

		this.addSql(
			`alter table "mngr"."user_tg" add constraint "user_tg_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade;`,
		);

		this.addSql(`alter table "mngr"."department" add column "parent_id" int null;`);
		this.addSql(
			`alter table "mngr"."department" add constraint "department_parent_id_foreign" foreign key ("parent_id") references "mngr"."department" ("id") on update cascade on delete set null;`,
		);

		this.addSql(
			`alter table "client_responsible_report" add column "realization_clients_now_sum" int null, add column "plan" int null;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(`drop table if exists "mngr"."user_tg" cascade;`);

		this.addSql(
			`alter table "mngr"."department" drop constraint "department_parent_id_foreign";`,
		);

		this.addSql(`alter table "mngr"."department" drop column "parent_id";`);

		this.addSql(
			`alter table "client_responsible_report" drop column "realization_clients_now_sum", drop column "plan";`,
		);
	}
}
