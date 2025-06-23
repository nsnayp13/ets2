import { Migration } from '@mikro-orm/migrations';

export class Migration20250204075223 extends Migration {
	override async up(): Promise<void> {
		this.addSql(
			`alter table "client_responsible_month_history_entity" add column "potential" int null;`,
		);
	}

	override async down(): Promise<void> {
		this.addSql(
			`alter table "client_responsible_month_history_entity" drop column "potential";`,
		);
	}
}
