import { Options, ReflectMetadataProvider } from '@mikro-orm/core';
import { Migrator } from '@mikro-orm/migrations';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import * as process from 'process';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { ContractorEntity } from '../../../../apps/back/src/app/service/entity/contractor.entity';
import { ClientEntity } from '../../../../apps/back/src/app/service/entity/client.entity';
import { AddressEntity } from '../../../../apps/back/src/app/service/entity/address.entity';
import { ClientAddressEntity } from '../../../../apps/back/src/app/service/entity/client-address.entity';
import { ClientContractorEntity } from '../../../../apps/back/src/app/service/entity/client-contractor.entity';
import { ClientContactEntity } from '../../../../apps/back/src/app/service/entity/client-contact.entity';
import { ClientAccountEntity } from '../../../../apps/back/src/app/service/entity/client-account.entity';
import { CompanyEntity } from '../../../../apps/back/src/app/service/entity/company.entity';
import { ContactEntity } from '../../../../apps/back/src/app/service/entity/contact.entity';
import { ContactPhoneEntity } from '../../../../apps/back/src/app/service/entity/contact-phone.entity';
import { PartnerEntity } from '../../../../apps/back/src/app/service/department/partner.entity';
import { CallProviderEntity } from '../../../../apps/back/src/app/service/call-provider/call-provider.entity';
import * as fs from 'fs';
import { BrandEntity } from '../../../../apps/back/src/app/service/testEntity/brand.entity';
import { ProductEntity } from '../../../../apps/back/src/app/service/product/product.entity';
import { OfferEntity } from '../../../../apps/back/src/app/service/offer/offer.entity';
import { PartnerMapEntity } from '../../../../apps/back/src/app/service/testEntity/partner-map.entity';
import { DiscountBrandEntity } from '../../../../apps/back/src/app/service/entity/discount-brand.entity';
import { AccountEntity } from '../../../../apps/back/src/app/service/account/account.entity';
import { ProductShortName, YaDirectAds } from '@ets/service';
import { DepartmentEntity } from '../../../../apps/back/src/app/service/entity/department.entity';
import { JwtRefreshTokenEntity } from '../../../../apps/back/src/app/service/jwt/jwt-refresh-token.entity';
import { CallEntity } from '../../../../apps/back/src/app/service/entity/call.entity';
import { ClientResponsibleMonthHistoryEntity } from '../../../../apps/back/src/app/service/client/client-responsible-report/client-responsible-month-history.entity';
import { MeetingEntity } from '../../../../apps/back/src/app/service/client/meeting.entity';
import { UserEntity } from '../../../../apps/back/src/app/service/user/user.entity';
import { UserExtEntity } from '../../../../apps/back/src/app/service/user-ext/user-ext.entity';
import { ClientResponsibleReportEntity } from '../../../../apps/back/src/app/service/client/client-responsible-report/client-responsible-report.entity';
import { AvitoAdsEntity } from '../../../../apps/back/src/app/service/avito/avito-ads.entity';
import { LeadEntity } from '../../../../apps/back/src/app/service/client/lead/entities/lead.entity';
import { RealizationEntity } from '../../../../apps/back/src/app/service/realization/realization.entity';
import { RealizationProductEntity } from '../../../../apps/back/src/app/service/realization-product/realization-product.entity';
import { UserTgEntity } from '../../../../apps/back/src/app/service/user/user-tg.entity';
import { OrderEntity } from '../../../../apps/back/src/app/service/order/order.entity';
import { ItemEntity } from '../../../../apps/back/src/app/service/order/item.entity';
import { HitEntity } from '../../../../apps/back/src/app/service/hit/hit.entity';
import { ComponentEntity } from '../../../../apps/back/src/app/service/rights/component.entity';
import { RoleEntity } from '../../../../apps/back/src/app/service/rights/role.entity';
import { ComponentUserEntity } from '../../../../apps/back/src/app/service/rights/component-user.entity';
import { ComponentRoleEntity } from '../../../../apps/back/src/app/service/rights/component-role.entity';
import { ModuleEntity } from '../../../../apps/back/src/app/service/rights/module.entity';
import { KitMainEntity } from '../../../../apps/back/src/app/service/kit/kit-main.entity';
import { KitEntity } from '../../../../apps/back/src/app/service/kit/kit.entity';
import { ComplexReplaceEntity } from '../../../../apps/back/src/app/service/complex/complex-replace.entity';
import { AssociatedEntity } from '../../../../apps/back/src/app/service/associated/associated';
import { LoyaltyEntity } from '../../../../apps/back/src/app/service/loyalty/loyalty.entity';
import { LoyaltyBrandRateEntity } from '../../../../apps/back/src/app/service/loyalty/loyalty-brand-rate.entity';
import { BasketEntity } from '../../../../apps/back/src/app/service/order/basket.entity';
import { LoyaltyProductEntity } from '../../../../apps/back/src/app/service/loyalty/loyalty-product.entity';

let envPath = process.env.LOCAL_ROOT_PATH
	? path.join(process.env.LOCAL_ROOT_PATH, '.prod.env')
	: '.prod.env';
if (!fs.existsSync(envPath)) {
	envPath = process.env.LOCAL_ROOT_PATH ? path.join(process.env.LOCAL_ROOT_PATH, '.env') : '.env';
}

dotenv.config({ path: envPath, override: true });

console.log(envPath);

/* @description ТОЛЬКО ДЛЯ ЛОКАЛЬНОЙ РАЗРАБОТКИ */
export const microOrmConfigDev: Options = {
	extensions: [Migrator],
	driver: PostgreSqlDriver,
	host: process.env.CFG_DB_HOST,
	port: Number(process.env.CFG_DB_PORT) ?? 5432,
	user: process.env.CFG_DB_USERNAME,
	password: process.env.CFG_DB_PASSWORD,
	dbName: process.env.CFG_DB_DATABASE,
	entities: [
		CallEntity,
		JwtRefreshTokenEntity,
		DepartmentEntity,
		UserEntity,
		UserExtEntity,
		YaDirectAds,
		ProductShortName,
		DiscountBrandEntity,
		AccountEntity,
		CallProviderEntity,
		ContractorEntity,
		ClientEntity,
		AddressEntity,
		ClientAddressEntity,
		ClientContractorEntity,
		ClientContactEntity,
		ClientAccountEntity,
		CompanyEntity,
		ContactEntity,
		ContactPhoneEntity,
		PartnerEntity,
		BrandEntity,
		ProductEntity,
		OfferEntity,
		PartnerMapEntity,
		ClientResponsibleMonthHistoryEntity,
		MeetingEntity,
		ClientResponsibleReportEntity,
		AvitoAdsEntity,
		LeadEntity,
		RealizationEntity,
		RealizationProductEntity,
		UserTgEntity,
		OrderEntity,
		ItemEntity,
		HitEntity,
		ComponentEntity,
		RoleEntity,
		ComponentUserEntity,
		ComponentRoleEntity,
		ModuleEntity,
		KitEntity,
		KitMainEntity,
		ComplexReplaceEntity,
		AssociatedEntity,
		LoyaltyEntity,
		LoyaltyBrandRateEntity,
		BasketEntity,
		LoyaltyProductEntity,
	],
	forceUtcTimezone: true,
	timezone: '+03:00',
	pool: {
		min: 0,
		max: 100,
	},
	metadataProvider: ReflectMetadataProvider,
	// seeder: {
	//   path: './dist/seeder',
	//   pathTs: './src/seeder',
	//   glob: '!(*.d).{js,ts}',
	//   emit: 'ts',
	//   defaultSeeder: 'DatabaseSeeder',
	//   fileName: (className: string) => className,
	// },
	debug: true, //config.env === 'development',
};

export default microOrmConfigDev;
