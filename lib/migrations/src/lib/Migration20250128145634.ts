import { Migration } from '@mikro-orm/migrations';

export class Migration20250128145634 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "ordr"."realization" ("id" bigserial primary key, "period" timestamptz(6) not null, "debit" numeric not null, "is_paid" boolean not null, "business_trans" varchar(255) not null, "partner_id" int not null, "date_payment" timestamptz null, "doc_name" varchar(250) null, "author_id" int null, "contractor_id" int not null);`);

    this.addSql(`create table "ordr"."realization_product" ("id" bigserial primary key, "product_id" bigint not null, "qty" numeric not null, "price" numeric not null, "sum" numeric not null, "realization_id" bigint not null, "points" int null, "cost_sum" numeric null, "position_number" int null, "warehouse_goods" boolean not null default true);`);
    this.addSql(`create index "realization_product_idx" on "ordr"."realization_product" ("product_id");`);
    this.addSql(`create index "realization_product_idx1" on "ordr"."realization_product" ("realization_id");`);

    this.addSql(`alter table "ordr"."realization" add constraint "realization_partner_id_foreign" foreign key ("partner_id") references "partner"."partner" ("id") on update cascade;`);
    this.addSql(`alter table "ordr"."realization" add constraint "realization_contractor_id_foreign" foreign key ("contractor_id") references "cstmr"."requisite" ("id") on update cascade;`);

    this.addSql(`alter table "ordr"."realization_product" add constraint "realization_product_product_id_foreign" foreign key ("product_id") references "prdt"."product" ("id") on update cascade;`);
    this.addSql(`alter table "ordr"."realization_product" add constraint "realization_product_realization_id_foreign" foreign key ("realization_id") references "ordr"."realization" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "ordr"."realization_product" drop constraint "realization_product_realization_id_foreign";`);

    this.addSql(`drop table if exists "ordr"."realization" cascade;`);

    this.addSql(`drop table if exists "ordr"."realization_product" cascade;`);
  }

}
