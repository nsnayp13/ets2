import { Migration } from '@mikro-orm/migrations';

export class Migration20250228083459 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "mngr"."user" add column "customer_id" int null;`);

    this.addSql(`alter table "lead" alter column "date_create" type timestamptz(6) using ("date_create"::timestamptz(6));`);
    this.addSql(`alter table "lead" alter column "date_create" set default 'now()';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "mngr"."user" drop column "customer_id";`);

    this.addSql(`alter table "lead" alter column "date_create" drop default;`);
    this.addSql(`alter table "lead" alter column "date_create" type timestamptz(6) using ("date_create"::timestamptz(6));`);
  }

}
