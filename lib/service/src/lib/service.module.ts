import { Module } from '@nestjs/common';
import { getRepositoryToken, MikroOrmModule } from '@mikro-orm/nestjs';
import { HttpModule } from '@nestjs/axios';

// Entities
import { ALL_ENTITIES } from './entities';
import { OffersOutgoingEntity } from './offer/offers-outgoing.entity';
import { OutboxTaskEntity } from './outbox-task/domain/outbox-task.entity';
import { UserEntity } from './user/user.entity';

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
import { BonusCalculationService } from './bonus/bonus-calculation.service';
import { YadirectService } from './ya-direct/yadirect.service';
import { BitrixService } from './bitrix/bitrix.service';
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
import { PeriodService } from './utils/period.service';
import { BasketItemActualityService } from './order/basket-item-actuality.service';
import { OfferFacade } from './offer/offer.facade';
import { RefundRequestService } from './refund-request/refund-request.service';
import { PriceListService } from './pricelist/price-list.service';
import { PricelistOdataService } from './odata/pricelist-odata.service';
import { CatalogLevelService } from './catalog/catalog-level.service';
import { ChatGptService } from './chatgpt/chatgpt.service';
import { UserTableFilterService } from './user-table-filter/user-table-filter.service';

// Repositories
import { OutboxTaskRepository } from './outbox-task/repository/outbox-task.repository';
import { UserRepository } from './user/user.repository';

import { DataPreloaderService } from './graphql/data-preloader.service';
import { EnvConfigModule } from '@ets/config';
import { CallService } from './call/call.service';
import { LeadService } from './client/lead/lead.service';
import { ClientStatService } from './client/stat/client-stat.service';
import { OdataBuilderServiceKA, OdataBuilderServiceALFA } from './odata/odata-builder.service';
import { OneSDocumentStreamService } from './odata/one-s-document-stream.service';

const repositories = [
	{
		provide: getRepositoryToken(OutboxTaskEntity),
		useClass: OutboxTaskRepository,
	},
	{
		provide: getRepositoryToken(UserEntity),
		useClass: UserRepository,
	},
];

@Module({
	imports: [
		MikroOrmModule.forFeature([...ALL_ENTITIES, OffersOutgoingEntity]),
		HttpModule,
		EnvConfigModule,
	],
	providers: [
		// Services
		UserService,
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
		BonusCalculationService,
		YadirectService,
		BitrixService,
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
		CatalogLevelService,
		ChatGptService,
		UserTableFilterService,
		// OData Services
		OdataBuilderServiceKA,
		OdataBuilderServiceALFA,
		OneSDocumentStreamService,
		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,
		TaskQb,

		// Mappers
		UserMapper,

		OfferFacade,
		DataPreloaderService,

		...repositories,
	],
	exports: [
		MikroOrmModule,
		// Services
		UserService,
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
		BonusCalculationService,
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
		CatalogLevelService,
		ChatGptService,
		UserTableFilterService,
		YadirectService,
		BitrixService,
		// OData Services
		OdataBuilderServiceKA,
		OdataBuilderServiceALFA,
		OneSDocumentStreamService,
		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,
		TaskQb,

		// Mappers
		UserMapper,

		OfferFacade,

		DataPreloaderService,

		...repositories.map(repo => repo.provide),
	],
})
export class ServiceModule {}
