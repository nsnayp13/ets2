import { Migration } from '@mikro-orm/migrations';

export class Migration20250123070741 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create schema if not exists "cstmr";`);
    this.addSql(`create schema if not exists "prdt";`);
    this.addSql(`create schema if not exists "ordr";`);
    this.addSql(`create schema if not exists "partner";`);
    this.addSql(`create schema if not exists "mngr";`);
    this.addSql(`create table "cstmr"."customer" ("id" bigserial primary key, "dc" timestamptz(6) null default now(), "email" varchar(150) null, "password" varchar(50) null, "phone" int8 null);`);

    this.addSql(`create table "cstmr"."address_data" ("id" bigserial primary key, "area" varchar(255) null, "area_fias_id" varchar(255) null, "area_kladr_id" varchar(255) null, "area_type" varchar(255) null, "area_type_full" varchar(255) null, "area_with_type" varchar(255) null, "beltway_distance" varchar(255) null, "beltway_hit" varchar(255) null, "block" varchar(255) null, "block_type" varchar(255) null, "block_type_full" varchar(255) null, "capital_marker" varchar(255) null, "city" varchar(255) null, "city_area" varchar(255) null, "city_district" varchar(255) null, "city_district_fias_id" varchar(255) null, "city_district_kladr_id" varchar(255) null, "city_district_type" varchar(255) null, "city_district_type_full" varchar(255) null, "city_district_with_type" varchar(255) null, "city_fias_id" varchar(255) null, "city_kladr_id" varchar(255) null, "city_type" varchar(255) null, "city_type_full" varchar(255) null, "city_with_type" varchar(255) null, "country" varchar(255) null, "fias_id" varchar(255) null, "fias_level" varchar(255) null, "flat" varchar(255) null, "flat_area" varchar(255) null, "flat_price" varchar(255) null, "flat_type" varchar(255) null, "flat_type_full" varchar(255) null, "geo_lat" varchar(255) null, "geo_lon" varchar(255) null, "history_values" varchar(255) null, "house" varchar(255) null, "house_fias_id" varchar(255) null, "house_kladr_id" varchar(255) null, "house_type" varchar(255) null, "house_type_full" varchar(255) null, "kladr_id" varchar(255) null, "metro" varchar(255) null, "okato" varchar(255) null, "oktmo" varchar(255) null, "postal_box" varchar(255) null, "postal_code" varchar(255) null, "qc_geo" varchar(255) null, "region" varchar(255) null, "region_fias_id" varchar(255) null, "region_kladr_id" varchar(255) null, "region_type" varchar(255) null, "region_type_full" varchar(255) null, "region_with_type" varchar(255) null, "settlement" varchar(255) null, "settlement_fias_id" varchar(255) null, "settlement_kladr_id" varchar(255) null, "settlement_type" varchar(255) null, "settlement_type_full" varchar(255) null, "settlement_with_type" varchar(255) null, "source" varchar(255) null, "square_meter_price" varchar(255) null, "street" varchar(255) null, "street_fias_id" varchar(255) null, "street_kladr_id" varchar(255) null, "street_type" varchar(255) null, "street_type_full" varchar(255) null, "street_with_type" varchar(255) null, "tax_office" varchar(255) null, "tax_office_legal" varchar(255) null, "timezone" varchar(255) null, "address_string" varchar(255) null, "address_custom" varchar(255) null);`);

    this.addSql(`create table "prdt"."brand" ("id" bigserial primary key, "dc" timestamptz(6) not null default now(), "code" varchar(100) not null, "name" varchar(150) not null, "main_id" bigint not null, "treated" boolean not null default false, "mark_deletion" boolean not null default false);`);

    this.addSql(`create table "cstmr"."call_provider" ("id" serial primary key, "name" varchar(255) null);`);

    this.addSql(`create table "cstmr"."company" ("id" bigserial primary key, "dc" timestamptz(6) not null default now(), "name" varchar(250) null, "active" boolean not null default true, "code_1c" varchar(8) null);`);

    this.addSql(`create table "cstmr"."contact_person" ("id" serial primary key, "name" varchar(100) null, "second_name" varchar(100) null, "last_name" varchar(100) null, "enabled" boolean not null default true);`);

    this.addSql(`create table "cstmr"."contact_person_phone" ("id" serial primary key, "contact_person_id" int not null, "phone_number" int8 null, "ext" varchar(255) null);`);

    this.addSql(`create table "cstmr"."requisite" ("id" serial primary key, "code_1c" varchar(8) not null, "idrref_1c" uuid null);`);

    this.addSql(`create table "prdt"."cross_group" ("id" bigserial primary key, "dc" timestamptz(6) null);`);

    this.addSql(`create table "ordr"."_d_discount_type" ("id" serial primary key, "name" varchar(80) null, "coef" float8 null, "s" int null);`);

    this.addSql(`create table "cstmr"."discount_by_brand" ("id" serial primary key, "customer_id" bigint not null, "brand_id" bigint not null, "discount_type_id" int not null, "active" boolean not null default false, "discount_type_new_id" int null);`);

    this.addSql(`create table "prdt"."multiplicity_sale_template" ("id" serial primary key, "name" varchar(255) not null, "description" text null);`);

    this.addSql(`create table "partner"."partner" ("id" serial primary key, "title" varchar(300) null, "address" varchar(255) null, "work_time" varchar(255) null, "telephone" varchar(255) null, "email" varchar(255) null, "map" varchar(255) null, "timezone" int null, "warehouse_code" varchar(8) null, "short_name" varchar(255) null);`);

    this.addSql(`create table "partner"."partner_map" ("id" serial primary key, "partner_id_from" int not null, "partner_id_to" int not null, "srok" int not null, "coef" float8 not null default 1, "air_timeframe" int null, "air_price" int2 null, "active" boolean not null default true, "air_active" boolean not null default false);`);

    this.addSql(`create table "prdt"."price_type" ("id" serial primary key, "name" varchar(255) null);`);

    this.addSql(`create table "prdt"."price" ("id" bigserial primary key, "dc" timestamptz(6) null default now(), "status" varchar(6) not null default 'Nw', "delivery_days" int2 null, "coef" numeric not null default 1, "name" varchar(150) not null, "trusted" boolean null, "partner_id" int not null, "type" int not null, "delivery_prob" int2 null default 100, "delivery_prob_id" int null default 5, "min_sum" numeric null, "multiplicity_sale_template_id" int not null default 1);`);

    this.addSql(`create table "prdt"."product_type" ("id" serial primary key, "name" varchar(100) not null);`);

    this.addSql(`create table "prdt"."product" ("id" bigserial primary key, "dc" timestamptz(6) not null default now(), "oem" varchar(50) not null, "brand_id" bigint not null, "cross_group_id" bigint null, "cross_group_old" int null, "product_type_id" smallint not null default 5);`);
    this.addSql(`create index "product_idx_oem" on "prdt"."product" ("oem");`);

    this.addSql(`create table "product_short_name" ("product_id" bigint not null, "name" varchar(150) not null, constraint "product_short_name_pkey" primary key ("product_id"));`);

    this.addSql(`create table "prdt"."offer" ("id" bigserial primary key, "dc" timestamptz(6) not null default now(), "product_id" bigint not null, "price_id" bigint not null, "price" numeric not null, "rest" int not null, "is_actual" boolean not null default true, "name" varchar(255) null, "weight" numeric null, "min_price" numeric null, "mult_qty_sale" int not null default 1);`);

    this.addSql(`create table "mngr"."user" ("id" serial primary key, "name" varchar(30) null, "second_name" varchar(30) null, "last_name" varchar(30) null, "active" boolean not null default true);`);

    this.addSql(`create table "mngr"."department" ("id" serial primary key, "title" varchar(100) null, "head_user_id" int null);`);

    this.addSql(`create table "cstmr"."company_department" ("id" bigserial primary key, "company_id" bigint not null, "department_id" int not null, "responsible_id" int not null);`);

    this.addSql(`create table "cstmr"."company_department_contractor" ("id" bigserial primary key, "company_department_id" bigint not null, "contractor_id" int not null);`);

    this.addSql(`create table "cstmr"."company_department_contact_person" ("id" bigserial primary key, "company_department_id" bigint not null, "contact_person_id" int not null);`);
    this.addSql(`alter table "cstmr"."company_department_contact_person" add constraint "company_department_contact_person_contact_person_id_unique" unique ("contact_person_id");`);

    this.addSql(`create table "cstmr"."company_department_address" ("id" bigserial primary key, "company_department_id" bigint not null, "address_id" bigint not null);`);
    this.addSql(`alter table "cstmr"."company_department_address" add constraint "company_department_address_address_id_unique" unique ("address_id");`);

    this.addSql(`create table "cstmr"."company_department_account" ("id" bigserial primary key, "company_department_id" bigint not null, "account_id" bigint not null);`);
    this.addSql(`alter table "cstmr"."company_department_account" add constraint "company_department_account_account_id_unique" unique ("account_id");`);

    this.addSql(`create table "mngr"."user_ext" ("id" serial primary key, "user_id" int not null, "provider_id" int not null, "ext" varchar(255) null);`);

    this.addSql(`create table "ya_direct_ads" ("id" serial primary key, "product_id" bigint not null, "partner_id" int null, "company_id" int null, "group_id" int null, "ad_id" int null, "keywords_ids" text[] null, "active" boolean not null default false, "hand_stopped" boolean not null default false);`);
    this.addSql(`alter table "ya_direct_ads" add constraint "ya_direct_ads_product_id_unique" unique ("product_id");`);

    this.addSql(`alter table "prdt"."brand" add constraint "brand_main_id_foreign" foreign key ("main_id") references "prdt"."brand" ("id") on update cascade;`);

    this.addSql(`alter table "cstmr"."contact_person_phone" add constraint "contact_person_phone_contact_person_id_foreign" foreign key ("contact_person_id") references "cstmr"."contact_person" ("id") on update cascade;`);

    this.addSql(`alter table "cstmr"."discount_by_brand" add constraint "discount_by_brand_customer_id_foreign" foreign key ("customer_id") references "cstmr"."customer" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."discount_by_brand" add constraint "discount_by_brand_brand_id_foreign" foreign key ("brand_id") references "prdt"."brand" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."discount_by_brand" add constraint "discount_by_brand_discount_type_id_foreign" foreign key ("discount_type_id") references "ordr"."_d_discount_type" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."discount_by_brand" add constraint "discount_by_brand_discount_type_new_id_foreign" foreign key ("discount_type_new_id") references "ordr"."_d_discount_type" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table "partner"."partner_map" add constraint "partner_map_partner_id_from_foreign" foreign key ("partner_id_from") references "partner"."partner" ("id") on update cascade;`);
    this.addSql(`alter table "partner"."partner_map" add constraint "partner_map_partner_id_to_foreign" foreign key ("partner_id_to") references "partner"."partner" ("id") on update cascade;`);

    this.addSql(`alter table "prdt"."price" add constraint "price_partner_id_foreign" foreign key ("partner_id") references "partner"."partner" ("id") on update cascade;`);
    this.addSql(`alter table "prdt"."price" add constraint "price_type_foreign" foreign key ("type") references "prdt"."price_type" ("id") on update cascade;`);
    this.addSql(`alter table "prdt"."price" add constraint "price_multiplicity_sale_template_id_foreign" foreign key ("multiplicity_sale_template_id") references "prdt"."multiplicity_sale_template" ("id") on update cascade;`);

    this.addSql(`alter table "prdt"."product" add constraint "product_brand_id_foreign" foreign key ("brand_id") references "prdt"."brand" ("id") on update cascade;`);
    this.addSql(`alter table "prdt"."product" add constraint "product_cross_group_id_foreign" foreign key ("cross_group_id") references "prdt"."cross_group" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table "prdt"."product" add constraint "product_product_type_id_foreign" foreign key ("product_type_id") references "prdt"."product_type" ("id") on update cascade;`);

    this.addSql(`alter table "product_short_name" add constraint "product_short_name_product_id_foreign" foreign key ("product_id") references "prdt"."product" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table "prdt"."offer" add constraint "offer_product_id_foreign" foreign key ("product_id") references "prdt"."product" ("id") on update cascade;`);
    this.addSql(`alter table "prdt"."offer" add constraint "offer_price_id_foreign" foreign key ("price_id") references "prdt"."price" ("id") on update cascade;`);

    this.addSql(`alter table "mngr"."department" add constraint "department_head_user_id_foreign" foreign key ("head_user_id") references "mngr"."user" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table "cstmr"."company_department" add constraint "company_department_company_id_foreign" foreign key ("company_id") references "cstmr"."company" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."company_department" add constraint "company_department_department_id_foreign" foreign key ("department_id") references "partner"."partner" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."company_department" add constraint "company_department_responsible_id_foreign" foreign key ("responsible_id") references "mngr"."user" ("id") on update cascade;`);

    this.addSql(`alter table "cstmr"."company_department_contractor" add constraint "company_department_contractor_company_department_id_foreign" foreign key ("company_department_id") references "cstmr"."company_department" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."company_department_contractor" add constraint "company_department_contractor_contractor_id_foreign" foreign key ("contractor_id") references "cstmr"."requisite" ("id") on update cascade;`);

    this.addSql(`alter table "cstmr"."company_department_contact_person" add constraint "company_department_contact_person_company_department_id_foreign" foreign key ("company_department_id") references "cstmr"."company_department" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."company_department_contact_person" add constraint "company_department_contact_person_contact_person_id_foreign" foreign key ("contact_person_id") references "cstmr"."contact_person" ("id") on update cascade;`);

    this.addSql(`alter table "cstmr"."company_department_address" add constraint "company_department_address_company_department_id_foreign" foreign key ("company_department_id") references "cstmr"."company_department" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."company_department_address" add constraint "company_department_address_address_id_foreign" foreign key ("address_id") references "cstmr"."address_data" ("id") on update cascade;`);

    this.addSql(`alter table "cstmr"."company_department_account" add constraint "company_department_account_company_department_id_foreign" foreign key ("company_department_id") references "cstmr"."company_department" ("id") on update cascade;`);
    this.addSql(`alter table "cstmr"."company_department_account" add constraint "company_department_account_account_id_foreign" foreign key ("account_id") references "cstmr"."customer" ("id") on update cascade;`);

    this.addSql(`alter table "mngr"."user_ext" add constraint "user_ext_user_id_foreign" foreign key ("user_id") references "mngr"."user" ("id") on update cascade;`);
    this.addSql(`alter table "mngr"."user_ext" add constraint "user_ext_provider_id_foreign" foreign key ("provider_id") references "cstmr"."call_provider" ("id") on update cascade;`);

    this.addSql(`alter table "ya_direct_ads" add constraint "ya_direct_ads_product_id_foreign" foreign key ("product_id") references "prdt"."product" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "cstmr"."discount_by_brand" drop constraint "discount_by_brand_customer_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_account" drop constraint "company_department_account_account_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_address" drop constraint "company_department_address_address_id_foreign";`);

    this.addSql(`alter table "prdt"."brand" drop constraint "brand_main_id_foreign";`);

    this.addSql(`alter table "cstmr"."discount_by_brand" drop constraint "discount_by_brand_brand_id_foreign";`);

    this.addSql(`alter table "prdt"."product" drop constraint "product_brand_id_foreign";`);

    this.addSql(`alter table "mngr"."user_ext" drop constraint "user_ext_provider_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department" drop constraint "company_department_company_id_foreign";`);

    this.addSql(`alter table "cstmr"."contact_person_phone" drop constraint "contact_person_phone_contact_person_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_contact_person" drop constraint "company_department_contact_person_contact_person_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_contractor" drop constraint "company_department_contractor_contractor_id_foreign";`);

    this.addSql(`alter table "prdt"."product" drop constraint "product_cross_group_id_foreign";`);

    this.addSql(`alter table "cstmr"."discount_by_brand" drop constraint "discount_by_brand_discount_type_id_foreign";`);

    this.addSql(`alter table "cstmr"."discount_by_brand" drop constraint "discount_by_brand_discount_type_new_id_foreign";`);

    this.addSql(`alter table "prdt"."price" drop constraint "price_multiplicity_sale_template_id_foreign";`);

    this.addSql(`alter table "partner"."partner_map" drop constraint "partner_map_partner_id_from_foreign";`);

    this.addSql(`alter table "partner"."partner_map" drop constraint "partner_map_partner_id_to_foreign";`);

    this.addSql(`alter table "prdt"."price" drop constraint "price_partner_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department" drop constraint "company_department_department_id_foreign";`);

    this.addSql(`alter table "prdt"."price" drop constraint "price_type_foreign";`);

    this.addSql(`alter table "prdt"."offer" drop constraint "offer_price_id_foreign";`);

    this.addSql(`alter table "prdt"."product" drop constraint "product_product_type_id_foreign";`);

    this.addSql(`alter table "product_short_name" drop constraint "product_short_name_product_id_foreign";`);

    this.addSql(`alter table "prdt"."offer" drop constraint "offer_product_id_foreign";`);

    this.addSql(`alter table "ya_direct_ads" drop constraint "ya_direct_ads_product_id_foreign";`);

    this.addSql(`alter table "mngr"."department" drop constraint "department_head_user_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department" drop constraint "company_department_responsible_id_foreign";`);

    this.addSql(`alter table "mngr"."user_ext" drop constraint "user_ext_user_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_contractor" drop constraint "company_department_contractor_company_department_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_contact_person" drop constraint "company_department_contact_person_company_department_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_address" drop constraint "company_department_address_company_department_id_foreign";`);

    this.addSql(`alter table "cstmr"."company_department_account" drop constraint "company_department_account_company_department_id_foreign";`);

    this.addSql(`drop table if exists "cstmr"."customer" cascade;`);

    this.addSql(`drop table if exists "cstmr"."address_data" cascade;`);

    this.addSql(`drop table if exists "prdt"."brand" cascade;`);

    this.addSql(`drop table if exists "cstmr"."call_provider" cascade;`);

    this.addSql(`drop table if exists "cstmr"."company" cascade;`);

    this.addSql(`drop table if exists "cstmr"."contact_person" cascade;`);

    this.addSql(`drop table if exists "cstmr"."contact_person_phone" cascade;`);

    this.addSql(`drop table if exists "cstmr"."requisite" cascade;`);

    this.addSql(`drop table if exists "prdt"."cross_group" cascade;`);

    this.addSql(`drop table if exists "ordr"."_d_discount_type" cascade;`);

    this.addSql(`drop table if exists "cstmr"."discount_by_brand" cascade;`);

    this.addSql(`drop table if exists "prdt"."multiplicity_sale_template" cascade;`);

    this.addSql(`drop table if exists "partner"."partner" cascade;`);

    this.addSql(`drop table if exists "partner"."partner_map" cascade;`);

    this.addSql(`drop table if exists "prdt"."price_type" cascade;`);

    this.addSql(`drop table if exists "prdt"."price" cascade;`);

    this.addSql(`drop table if exists "prdt"."product_type" cascade;`);

    this.addSql(`drop table if exists "prdt"."product" cascade;`);

    this.addSql(`drop table if exists "product_short_name" cascade;`);

    this.addSql(`drop table if exists "prdt"."offer" cascade;`);

    this.addSql(`drop table if exists "mngr"."user" cascade;`);

    this.addSql(`drop table if exists "mngr"."department" cascade;`);

    this.addSql(`drop table if exists "cstmr"."company_department" cascade;`);

    this.addSql(`drop table if exists "cstmr"."company_department_contractor" cascade;`);

    this.addSql(`drop table if exists "cstmr"."company_department_contact_person" cascade;`);

    this.addSql(`drop table if exists "cstmr"."company_department_address" cascade;`);

    this.addSql(`drop table if exists "cstmr"."company_department_account" cascade;`);

    this.addSql(`drop table if exists "mngr"."user_ext" cascade;`);

    this.addSql(`drop table if exists "ya_direct_ads" cascade;`);

    this.addSql(`drop schema if exists "cstmr";`);
    this.addSql(`drop schema if exists "prdt";`);
    this.addSql(`drop schema if exists "ordr";`);
    this.addSql(`drop schema if exists "partner";`);
    this.addSql(`drop schema if exists "mngr";`);
  }

}
