import { Migration } from '@mikro-orm/migrations';

export class Migration20250123071225 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "cstmr"."customer" drop column "password";`);

    this.addSql(`alter table "cstmr"."customer" add column "password_hash" varchar(255) null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "cstmr"."customer" drop column "password_hash";`);

    this.addSql(`alter table "cstmr"."customer" add column "password" varchar(50) null;`);
  }

}
