import { Migration } from '@mikro-orm/migrations';

export class Migration20241127100505 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create schema if not exists "mngr";`);
    this.addSql(`create table "mngr"."user" ("id" serial primary key, "name" varchar(30) null, "second_name" varchar(30) null, "last_name" varchar(30) null, "active" boolean not null default true);`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "mngr"."user" cascade;`);
    this.addSql(`drop schema if exists "mngr";`);
  }

}
