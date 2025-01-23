import { Migration } from '@mikro-orm/migrations';

export class Migration20250123070938 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "jwt" ("id" serial primary key, "token" varchar(255) not null, "expiration_date" timestamptz not null, "account_id" bigint not null);`);

    this.addSql(`alter table "jwt" add constraint "jwt_account_id_foreign" foreign key ("account_id") references "cstmr"."customer" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "jwt" cascade;`);
  }

}
