import { Migration } from '@mikro-orm/migrations';

export class Migration20260428103000 extends Migration {
	override async up(): Promise<void> {
		this.addSql(`
			alter table "public"."sto_repair_job"
			add column if not exists "planned_pickup_at" timestamptz(6) null,
			add column if not exists "nameplate" varchar(100) null,
			add column if not exists "warehouse_received_at" timestamptz(6) null,
			add column if not exists "warehouse_driver_name" varchar(100) null,
			add column if not exists "repair_dispatched_at" timestamptz(6) null,
			add column if not exists "repair_driver_name" varchar(100) null,
			add column if not exists "returned_to_warehouse_at" timestamptz(6) null,
			add column if not exists "return_driver_name" varchar(100) null;
		`);
	}

	override async down(): Promise<void> {
		this.addSql(`
			alter table "public"."sto_repair_job"
			drop column if exists "return_driver_name",
			drop column if exists "returned_to_warehouse_at",
			drop column if exists "repair_driver_name",
			drop column if exists "repair_dispatched_at",
			drop column if exists "warehouse_driver_name",
			drop column if exists "warehouse_received_at",
			drop column if exists "nameplate",
			drop column if exists "planned_pickup_at";
		`);
	}
}
