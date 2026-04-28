import { Migration } from '@mikro-orm/migrations';

export class Migration20260427120000 extends Migration {
	override async up(): Promise<void> {
		this.addSql(`
			create table if not exists "public"."sto_post" (
				"id" bigserial primary key,
				"code" varchar(50) not null,
				"name" varchar(100) not null,
				"responsible_name" varchar(100) not null,
				"sort_order" int4 not null default 0,
				"is_active" boolean not null default true,
				"date_create" timestamptz(6) not null default now(),
				"date_modified" timestamptz(6) not null default now(),
				constraint "sto_post_code_unique" unique ("code")
			);
		`);

		this.addSql(`
			insert into "public"."sto_post" ("code", "name", "responsible_name", "sort_order")
			values
				('post-1', 'Пост 1', 'Андреев А', 1),
				('post-2', 'Пост 2', 'Солопов А', 2),
				('post-3', 'Пост 3', 'Прохоренков А', 3),
				('post-4', 'Пост 4', 'Шапкин И', 4),
				('post-5', 'Пост 5', 'Горбачев Д', 5),
				('post-6', 'Пост 6', 'Кузьмин И', 6)
			on conflict ("code") do update
			set
				"name" = excluded."name",
				"responsible_name" = excluded."responsible_name",
				"sort_order" = excluded."sort_order",
				"is_active" = true,
				"date_modified" = now();
		`);

		this.addSql(`
			create table if not exists "public"."sto_repair_job" (
				"id" bigserial primary key,
				"code" varchar(50) not null,
				"name" varchar(150) not null,
				"car" varchar(150) not null default '',
				"created_by_user_id" int4 null,
				"color_id" varchar(30) not null,
				"repair_kanban_column_id" varchar(50) not null,
				"arrival_to_sto_at" timestamptz(6) null,
				"diagnostic_done" boolean not null default false,
				"needs_replan" boolean not null default false,
				"repair_approval_expires_at" timestamptz(6) null,
				"repair_confirmed_at" timestamptz(6) null,
				"repair_reserved_at" timestamptz(6) null,
				"date_create" timestamptz(6) not null default now(),
				"date_modified" timestamptz(6) not null default now(),
				constraint "sto_repair_job_code_unique" unique ("code")
			);
		`);

		this.addSql(`
			create table if not exists "public"."sto_repair_stage" (
				"id" bigserial primary key,
				"job_id" bigint not null,
				"kind" varchar(20) not null,
				"status" varchar(20) not null,
				"post_id" bigint not null,
				"start_slot" int4 not null,
				"duration" int4 not null,
				constraint "sto_repair_stage_job_kind_unique" unique ("job_id", "kind")
			);
		`);

		this.addSql(`
			alter table "public"."sto_repair_job"
			add constraint "sto_repair_job_created_by_user_id_fk"
			foreign key ("created_by_user_id") references "mngr"."user" ("id")
			on update cascade on delete set null;
		`);

		this.addSql(`
			alter table "public"."sto_repair_stage"
			add constraint "sto_repair_stage_job_id_fk"
			foreign key ("job_id") references "public"."sto_repair_job" ("id")
			on update cascade on delete cascade;
		`);

		this.addSql(`
			alter table "public"."sto_repair_stage"
			add constraint "sto_repair_stage_post_id_fk"
			foreign key ("post_id") references "public"."sto_post" ("id")
			on update cascade on delete restrict;
		`);
	}

	override async down(): Promise<void> {
		this.addSql(
			`alter table "public"."sto_repair_job" drop constraint if exists "sto_repair_job_created_by_user_id_fk";`,
		);
		this.addSql(
			`alter table "public"."sto_repair_stage" drop constraint if exists "sto_repair_stage_post_id_fk";`,
		);
		this.addSql(
			`alter table "public"."sto_repair_stage" drop constraint if exists "sto_repair_stage_job_id_fk";`,
		);
		this.addSql(`drop table if exists "public"."sto_repair_stage";`);
		this.addSql(`drop table if exists "public"."sto_repair_job";`);
		this.addSql(`drop table if exists "public"."sto_post";`);
	}
}
