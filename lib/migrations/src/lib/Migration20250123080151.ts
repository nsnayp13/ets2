import { Migration } from '@mikro-orm/migrations';

export class Migration20250123080151 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "jwt-refresh-token" ("id" serial primary key, "token" varchar(255) not null, "expiration_date" timestamptz not null, "account_id" bigint not null);`);

    this.addSql(`create table "jwt-access-token" ("id" serial primary key, "token" varchar(255) not null, "expiration_date" timestamptz not null, "refresh_token_id" int not null);`);

    this.addSql(`alter table "jwt-refresh-token" add constraint "jwt-refresh-token_account_id_foreign" foreign key ("account_id") references "cstmr"."customer" ("id") on update cascade;`);

    this.addSql(`alter table "jwt-access-token" add constraint "jwt-access-token_refresh_token_id_foreign" foreign key ("refresh_token_id") references "jwt-refresh-token" ("id") on update cascade;`);

    this.addSql(`drop table if exists "jwt" cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "jwt-access-token" drop constraint "jwt-access-token_refresh_token_id_foreign";`);

    this.addSql(`create table "jwt" ("id" serial primary key, "token" varchar(255) not null, "expiration_date" timestamptz not null, "account_id" bigint not null);`);

    this.addSql(`alter table "jwt" add constraint "jwt_account_id_foreign" foreign key ("account_id") references "cstmr"."customer" ("id") on update cascade;`);

    this.addSql(`drop table if exists "jwt-refresh-token" cascade;`);

    this.addSql(`drop table if exists "jwt-access-token" cascade;`);
  }

}
