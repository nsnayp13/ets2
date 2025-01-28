import { Migration } from '@mikro-orm/migrations';

export class Migration20250128110210 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "cstmr"."calls" ("id" bigserial primary key, "bitrix_user_id" int null, "phone_number" int8 null, "dc" timestamptz(6) null, "incoming" boolean null, "temp" boolean null, "duration" int null, "status" int null, "status_code" int null, "provider_id" int null, "link_record" text null, "id_old" int null, "ext" int null, "record_fetched" boolean null default true, "user_id" int null, "beeline_record_id" int null, "params" text null, "company_department_id" bigint null, "utm" text null);`);

    this.addSql(`alter table "cstmr"."calls" add constraint "calls_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table "cstmr"."calls" add constraint "calls_company_department_id_foreign" foreign key ("company_department_id") references "cstmr"."company_department" ("id") on update cascade on delete set null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cstmr"."calls" cascade;`);
  }

}
