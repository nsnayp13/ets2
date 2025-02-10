import { Migration } from '@mikro-orm/migrations';

export class Migration20250206091759 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "lead" alter column "phone" type bigint using ("phone"::bigint);`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "lead" alter column "phone" type int using ("phone"::int);`);
  }

}
