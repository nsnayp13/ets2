import { Migration } from '@mikro-orm/migrations';

export class Migration20250123091425 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`drop table if exists "jwt-access-token" cascade;`);

    this.addSql(`alter table "jwt-refresh-token" drop column "expiration_date";`);
  }

  override async down(): Promise<void> {
    this.addSql(`create table "jwt-access-token" ("id" serial primary key, "token" varchar(255) not null, "expiration_date" timestamptz not null, "refresh_token_id" int not null);`);

    this.addSql(`alter table "jwt-access-token" add constraint "jwt-access-token_refresh_token_id_foreign" foreign key ("refresh_token_id") references "jwt-refresh-token" ("id") on update cascade;`);

    this.addSql(`alter table "jwt-refresh-token" add column "expiration_date" timestamptz not null;`);
  }

}
