import { Migration } from '@mikro-orm/migrations';

export class Migration20250407131821 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "avito_locations" ("id" bigserial primary key, "name" varchar(255) not null);`);

    this.addSql(`alter table "avito_ads" drop constraint "avito_ads_department_id_foreign";`);

    this.addSql(`alter table "cstmr"."requisite" add column "inn" varchar(20) null;`);

    this.addSql(`alter table "avito_ads" drop column "department_id";`);

    this.addSql(`alter table "avito_ads" add column "location_id" bigint not null;`);
    this.addSql(`alter table "avito_ads" add constraint "avito_ads_location_id_foreign" foreign key ("location_id") references "avito_locations" ("id") on update cascade;`);

    this.addSql(`alter table "mngr"."user" add column "partner_id" int null;`);
    this.addSql(`alter table "mngr"."user" add constraint "user_partner_id_foreign" foreign key ("partner_id") references "partner"."partner" ("id") on update cascade on delete set null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "avito_ads" drop constraint "avito_ads_location_id_foreign";`);

    this.addSql(`drop table if exists "avito_locations" cascade;`);

    this.addSql(`alter table "mngr"."user" drop constraint "user_partner_id_foreign";`);

    this.addSql(`alter table "cstmr"."requisite" drop column "inn";`);

    this.addSql(`alter table "avito_ads" drop column "location_id";`);

    this.addSql(`alter table "avito_ads" add column "department_id" int not null;`);
    this.addSql(`alter table "avito_ads" add constraint "avito_ads_department_id_foreign" foreign key ("department_id") references "partner"."partner" ("id") on update cascade;`);

    this.addSql(`alter table "mngr"."user" drop column "partner_id";`);
  }

}
