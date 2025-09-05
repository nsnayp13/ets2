import { Module } from '@nestjs/common';
import { getRepositoryToken, MikroOrmModule } from '@mikro-orm/nestjs';
import { HttpModule } from '@nestjs/axios';

// Entities
import { ALL_ENTITIES } from './entities';
import { OffersOutgoingEntity } from './offer/offers-outgoing.entity';
import { OutboxTaskEntity } from './outbox-task/domain/outbox-task.entity';

// Services
import { UserService } from './user/user.service';

import { CallProviderService } from './call-provider/call-provider.service';
import { ClientService } from './client/client.service';
import { CompanyService } from './company/company.service';
import { ContractorService } from './client/contractor/contractor.service';
import { OfferService } from './offer/offer.service';
import { ClientResponsibleMonthHistoryService } from './client/client-responsible-report/client-responsible-month-history.service';
import { AvitoService } from './avito/avito.service';
import { ManagerService } from './user/manager.service';
import { RealizationService } from './realization/realization.service';
import { DepartmentService } from './department/department.service';
import { PlanReportService } from './report/plan-report.service';
import { OrderService } from './order/order.service';
import { HitService } from './hit/hit.service';
import { RightsService } from './rights/rights.service';
import { BasketService } from './order/basket.service';
import { KitService } from './kit/kit.service';
import { AccountService } from './account/account.service';
import { AlternativeService } from './alternative/alternative.service';
import { ComplexReplaceService } from './complex/complex-replace.service';
import { AssociatedService } from './associated/associated.service';
import { ProductStockService } from './product/stock/product-stock.service';
import { LoyaltyService } from './loyalty/loyalty.service';
import { ProductService } from './product/product.service';
import { TaskService } from './task/task.service';
import { WarehouseOrderService } from './alfa-avto/warehouse-order.service';
import { OdataService } from './odata/odata.service';
import { ItemService } from './order/item.service';
import { OutboxTaskService } from './outbox-task/outbox-task.service';

// Query Builders
import { OfferQb } from './offer/offer.qb';
import { ClientQb } from './client/client.qb';
import { HitQb } from './hit/hit.qb';
import { ProductQb } from './product/product.qb';
import { KitQb } from './kit/kit.qb';
import { TaskQb } from './task/task.qb';

// Mappers
import { UserMapper } from './user/user.mapper';
import { OfferCalculationService } from './offer/offer-calculation.service';
import { UserExtService } from './user-ext/user-ext.service';
import { PeriodService } from './utils/period.service';
import { BasketItemActualityService } from './order/basket-item-actuality.service';
import { UserExtMapper } from './user-ext/user-ext.mapper';
import { OfferFacade } from './offer/offer.facade';
import { RefundRequestService } from './refund-request/refund-request.service';
import { PriceListService } from './pricelist/price-list.service';
import { PricelistOdataService } from './odata/pricelist-odata.service';

// Repositories
import { OutboxTaskRepository } from './outbox-task/repository/outbox-task.repository';
import { DataPreloaderService } from './graphql/data-preloader.service';

import { FtpModule } from 'nestjs-ftp';
import { CallService } from './call/call.service';
import { LeadService } from './client/lead/lead.service';
import { ClientStatService } from './client/stat/client-stat.service';
import { TelegramToken } from '@ets/config';
import { TelegramService } from './telegram/telegram.service';
import { Telegraf } from 'telegraf';

const repositories = [
	{
		provide: getRepositoryToken(OutboxTaskEntity),
		useClass: OutboxTaskRepository,
	},
];

@Module({
	imports: [
		MikroOrmModule.forFeature([...ALL_ENTITIES, OffersOutgoingEntity]),
		HttpModule,
		FtpModule.forRootFtpAsync({
			useFactory: async () => {
				const rawAddress = process.env.FTP_CALL_RECORDS_ADDRESS || '';
				let host: string | undefined = undefined;
				let port: number | undefined = undefined;
				let secure: boolean | 'implicit' | undefined = undefined;
				try {
					const url = new URL(
						/:\/\//.test(rawAddress) ? rawAddress : `ftp://${rawAddress}`,
					);
					host = url.hostname || undefined;
					port = url.port ? Number(url.port) : undefined;
					secure = url.protocol === 'ftps:' ? true : undefined;
				} catch {
					host = undefined;
					port = undefined;
					secure = undefined;
				}

				return {
					host: host || process.env.FTP_HOST || '127.0.0.1',
					port: port || (process.env.FTP_PORT ? Number(process.env.FTP_PORT) : 21),
					user: process.env.FTP_CALL_RECORDS_LOGIN,
					password: process.env.FTP_CALL_RECORDS_PASSWORD,
					secure,
				};
			},
		}),
	],
	providers: [
		// Services
		UserService,
		UserExtService,
		CallService,
		LeadService,
		CallProviderService,
		ClientService,
		CompanyService,
		ContractorService,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		ManagerService,
		RealizationService,
		DepartmentService,
		PlanReportService,
		OrderService,
		HitService,
		RightsService,
		BasketService,
		KitService,
		AccountService,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		LoyaltyService,
		ProductService,
		PeriodService,
		OfferCalculationService,
		ItemService,
		BasketItemActualityService,
		TaskService,
		WarehouseOrderService,
		RefundRequestService,
		OdataService,
		OutboxTaskService,
		PriceListService,
		PricelistOdataService,
		ClientStatService,

		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,
		TaskQb,

		// Mappers
		UserMapper,
		UserExtMapper,

		OfferFacade,
		DataPreloaderService,
		TelegramService,

		...repositories,

		{
			provide: Telegraf,
			useFactory: () => {
				return new Telegraf(TelegramToken);
			},
		},
	],
	exports: [
		MikroOrmModule,
		// Services
		UserService,
		UserExtService,
		CallService,
		LeadService,
		CallProviderService,
		ClientService,
		CompanyService,
		ContractorService,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		ManagerService,
		RealizationService,
		DepartmentService,
		PlanReportService,
		OrderService,
		HitService,
		RightsService,
		BasketService,
		KitService,
		AccountService,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		LoyaltyService,
		ProductService,
		PeriodService,
		OfferCalculationService,
		ItemService,
		BasketItemActualityService,
		TaskService,
		WarehouseOrderService,
		RefundRequestService,
		PriceListService,
		PricelistOdataService,
		OdataService,
		OutboxTaskService,
		ClientStatService,

		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,
		TaskQb,

		// Mappers
		UserMapper,
		UserExtMapper,

		OfferFacade,

		DataPreloaderService,
		TelegramService,

		...repositories.map(repo => repo.provide),
	],
})
export class ServiceModule {}
