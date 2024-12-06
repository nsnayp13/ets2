import { Migration } from '@mikro-orm/migrations';

export class Migration20241204083656 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "cstmr"."requisite" add column "code_1c" varchar(8) not null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "cstmr"."requisite" drop column "code_1c";`);
  }

}
