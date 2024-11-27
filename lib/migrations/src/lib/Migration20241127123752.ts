import { Migration } from '@mikro-orm/migrations';

export class Migration20241127123752 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create schema if not exists "cstmr";`);
    this.addSql(`create table "cstmr"."call_provider" ("id" serial primary key, "name" varchar(255) null);`);

    this.addSql(`create table "mngr"."user_ext" ("id" serial primary key, "user_id" int not null, "provider_id" int not null, "ext" varchar(255) null);`);

    this.addSql(`alter table "mngr"."user_ext" add constraint "user_ext_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade;`);
    this.addSql(`alter table "mngr"."user_ext" add constraint "user_ext_provider_id_foreign" foreign key ("provider_id") references "cstmr"."call_provider" ("id") on update cascade;`);

  }

  override async down(): Promise<void> {
    this.addSql(`alter table "mngr"."user_ext" drop constraint "user_ext_provider_id_foreign";`);

    this.addSql(`drop table if exists "cstmr"."call_provider" cascade;`);

    this.addSql(`drop table if exists "mngr"."user_ext" cascade;`);

    this.addSql(`drop schema if exists "cstmr";`);
  }

}
