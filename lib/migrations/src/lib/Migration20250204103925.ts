import { Migration } from '@mikro-orm/migrations';

export class Migration20250204103925 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`create table "client_responsible_report" ("id" serial primary key, "user_id" int not null, "period" date not null, "clients_now" int null, "clients_new" int null, "clients_fdm" int null, "clients_new_with_potential" int null, "meetings" int null, "calls_clients_new" int null, "calls_clients_fdm" int null, "realization_clients_new" int null, "realization_clients_new_sum" int null, "potential_positive" int null, "potential_negative" int null, "potential_fdm" int null, "potential_now" int null, "potential_diff" int null, "clients_now_unfilled" int null, "potential_fill" int null, "margin" int null, "clients_now_plan" int null, "clients_new_plan" int null, "clients_fdmplan" int null, "clients_new_with_potential_plan" int null, "meetings_plan" int null, "calls_clients_new_plan" int null, "calls_clients_fdmplan" int null, "realization_clients_new_plan" int null, "realization_clients_new_sum_plan" int null, "potential_positive_plan" int null, "potential_negative_plan" int null, "potential_fdmplan" int null, "potential_now_plan" int null, "potential_diff_plan" int null, "clients_now_unfilled_plan" int null, "potential_fill_plan" int null, "margin_plan" int null);`,
		);

		this.addSql(
			`alter table "client_responsible_report" add constraint "client_responsible_report_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(`drop table if exists "client_responsible_report" cascade;`);
	}
}
