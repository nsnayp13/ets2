import { Migration } from '@mikro-orm/migrations';

export class Migration20250130114011 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`create table "avito_ads" ("id" bigserial primary key, "product_id" bigint not null, "department_id" int not null, "avito_id" int8 not null, "active" boolean not null, "price" int not null);`,
		);

		this.addSql(
			`alter table "avito_ads" add constraint "avito_ads_product_id_foreign" foreign key ("product_id") references "prdt"."product" ("id") on update cascade;`,
		);
		this.addSql(
			`alter table "avito_ads" add constraint "avito_ads_department_id_foreign" foreign key ("department_id") references "partner"."partner" ("id") on update cascade;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(`drop table if exists "avito_ads" cascade;`);
	}
}
