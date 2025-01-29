import { Migration } from '@mikro-orm/migrations';

export class Migration20250129060600 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "client_responsible_month_history_entity" ("id" serial primary key, "period" timestamptz(6) not null, "user_id" int not null, "client_id" bigint not null);`);

    this.addSql(`alter table "client_responsible_month_history_entity" add constraint "client_responsible_month_history_entity_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade;`);
    this.addSql(`alter table "client_responsible_month_history_entity" add constraint "client_responsible_month_history_entity_client_id_foreign" foreign key ("client_id") references "cstmr"."company_department" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "client_responsible_month_history_entity" cascade;`);
  }

}
