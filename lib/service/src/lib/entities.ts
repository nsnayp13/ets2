// Централизованный массив всех сущностей
import { CallProviderEntity } from './call-provider/call-provider.entity';
import { UserEntity } from './user/user.entity';
import { UserExtEntity } from './user-ext/user-ext.entity';
import { ContractorEntity } from './entity/contractor.entity';
import { ClientEntity } from './entity/client.entity';
import { AddressEntity } from './entity/address.entity';
import { ClientAddressEntity } from './entity/client-address.entity';
import { ClientContractorEntity } from './entity/client-contractor.entity';
import { ClientContactEntity } from './entity/client-contact.entity';
import { ClientAccountEntity } from './entity/client-account.entity';
import { CompanyEntity } from './entity/company.entity';
import { CompanyStatusEntity } from './company/company-status.entity';
import { ContactEntity } from './entity/contact.entity';
import { ContactPhoneEntity } from './entity/contact-phone.entity';
import { SectionEntity } from './section/section.entity';
import { BrandEntity } from './testEntity/brand.entity';
import { Brand1cEntity } from './testEntity/brand-1c.entity';
import { DiscountEntity } from './testEntity/discount.entity';
import { DepartmentEntity } from './department/department.entity';
import { ProductEntity } from './product/product.entity';
import { Product1cEntity } from './product/product-1c.entity';
import { ProductTypeEntity } from './testEntity/product-type.entity';
import { ProductImageEntity } from './product/image/product-image.entity';
import { OfferEntity } from './offer/offer.entity';
import { DepartmentMapEntity } from './department/department-map/department-map.entity';
import { PartnerPeriodTypeEntity } from './department/partner-period-type/partner-period-type.entity';
import { PartnerPeriodMapEntity } from './department/partner-period-map/partner-period-map.entity';
import { DiscountBrandEntity } from './entity/discount-brand.entity';
import { AccountEntity } from './account/account.entity';
import { RealizationEntity } from './realization/realization.entity';
import { RealizationProductEntity } from './realization-product/realization-product.entity';
import { CallEntity } from './call/call.entity';
import { ClientResponsibleMonthHistoryEntity } from './client/client-responsible-report/client-responsible-month-history.entity';
import { MeetingEntity } from './client/meeting.entity';
import { ClientResponsibleReportEntity } from './client/client-responsible-report/client-responsible-report.entity';
import { AvitoAdsEntity } from './avito/avito-ads.entity';
import { LeadEntity } from './client/lead/entities/lead.entity';
import { AvitoLocationsEntity } from './avito/avito-locations.entity';
import { OrderEntity } from './order/order.entity';
import { ItemEntity } from './item/item.entity';
import { HitEntity } from './hit/hit.entity';
import { ComponentEntity } from './rights/component.entity';
import { RoleEntity } from './rights/role.entity';
import { ComponentUserEntity } from './rights/component-user.entity';
import { ComponentRoleEntity } from './rights/component-role.entity';
import { ModuleEntity } from './rights/module.entity';
import { RuleEntity } from './rights/rule.entity';
import { UserRuleEntity } from './rights/user-rule.entity';
import { RoleRuleEntity } from './rights/role-rule.entity';
import { BasketEntity } from './order/basket.entity';
import { KitEntity } from './kit/kit.entity';
import { KitMainEntity } from './kit/kit-main.entity';
import { ItemStatusEntity } from './item/item-status.entity';
import { AlternativeEntity } from './alternative/alternative.entity';
import { AlternativeGroupEntity } from './alternative/alternative-group.entity';
import { ComplexReplaceEntity } from './complex/complex-replace.entity';
import { ComplexReplaceProductEntity } from './complex/complex-replace-product.entity';
import { ComplexReplaceImageEntity } from './complex/complex-replace-image.entity';
import { AssociatedEntity } from './associated/associated';
import { LoyaltyEntity } from './loyalty/loyalty.entity';
import { LoyaltyBrandRateEntity } from './loyalty/brand-rate/loyalty-brand-rate.entity';
import { LoyaltyProductEntity } from './loyalty/product/loyalty-product.entity';
import { LoyaltyProductImagesEntity } from './loyalty/product/loyalty-product-images.entity';
import { LoyaltyProductOrderEntity } from './loyalty/product/loyalty-product-order.entity';
import { SessionEntity } from './session/session.entity';
import { ProductPriceEntity } from './product/price/product-price.entity';
import { UserTgEntity } from './user/user-tg.entity';
import { BonusPersonEntity } from './bonus/bonus-person.entity';
import { BonusPersonBrandRateEntity } from './bonus/bonus-person-brand-rate.entity';
import { BonusPersonDepartmentEntity } from './bonus/bonus-person-department.entity';
import { BonusPersonRewardEntity } from './bonus/bonus-person-reward.entity';
import { BonusPromocodeEntity } from './bonus/bonus-promocode.entity';
import { BonusRewardTypeEntity } from './bonus/bonus-reward-type.entity';
import { BonusWithdrawEntity } from './bonus/bonus-withdraw.entity';
import { CallStatusEntity } from './call/call-status.entity';
import { TaskEntity } from './task/task.entity';
import { TaskTypeEntity } from './task/task-type.entity';
import { TaskCommentEntity } from './task/task-comment.entity';
import { ClientStatDayEntity } from './client/stat/client-stat-day.entity';
import { TokenEntity } from './token/token.entity';
import { RefundRequestEntity } from './refund-request/refund-request.entity';
import { RefundRequestProductsEntity } from './refund-request/refund-request-products.entity';
import { RefundRequestReasonEntity } from './refund-request/refund-request-reason.entity';
import { RefundRequestStatusEntity } from './refund-request/refund-request-status.entity';
import { RefundRequestChatMessageEntity } from './refund-request/refund-request-chat-message.entity';
import { RefundRequestChatMessageAttachmentEntity } from './refund-request/refund-request-chat-message-attachment.entity';
import { RefundBrandResponsibleEntity } from './refund/refund-brand-responsible.entity';
import { RefundDocumentEntity } from './refund/refund-document.entity';
import { RefundBrandDocumentEntity } from './refund/refund-brand-document.entity';
import { OffersOutgoingEntity } from './offer/offers-outgoing.entity';
import { LoyaltyRewardEntity } from './loyalty/reward/loyalty-reward.entity';
import { OutboxTaskEntity } from './outbox-task/domain/outbox-task.entity';
import { WarehouseEntity } from './alfa-avto/warehouse.entity';
import { PriceListEntity } from './pricelist/price-list.entity';
import { PriceTypeEntity } from './testEntity/price-type.entity';
import { MultiplicitySaleTemplateEntity } from './testEntity/multiplicity-sale-template.entity';
import { CurrencyEntity } from './testEntity/currency.entity';
import { PriceListUploadEntity } from './entity/price-list-upload.entity';
import { PriceListUploadProductEntity } from './entity/price-list-upload-product.entity';
import { EmployeOnecEntity } from './entity/employe-onec.entity';
import { DocumentOnecEntity } from './entity/document-onec.entity';
import { DocumentTypeEntity } from './entity/document-type.entity';
import { EmailWatcherStateEntity } from './entity/email-watcher-state.entity';
import { CatalogLevelEntity } from './catalog/catalog-level.entity';
import { CatalogProductEntity } from './catalog/catalog-product.entity';
import { UserTableFilterEntity } from './user-table-filter/user-table-filter.entity';
import { ClientHistoryEntity } from './client/client-history.entity';
import { ClientInfoEntity } from './client/client-info.entity';
import { TypeServiceEntity } from './client/type-service.entity';
import { StatusDebtEntity } from './entity/status-debt.entity';
import { ClientTypeServiceEntity } from './client/client-type-service.entity';
import { Bitrix24TokenEntity } from './entity/bitrix-token.entyty';
import { HitOfferEntity } from './hit-offer';
import { HitCatalogEntity } from './hit-catalog/hit-catalog.entity';
import { OrderOnecStatusEntity } from './order-onec-status/order-onec-status.entity';
import { FileEntity } from './file/file.entity';
import { OfferRequestEntity } from './offer-request/offer-request.entity';
import { OfferRequestItemEntity } from './offer-request/offer-request-item.entity';
import { OfferRequestMessageEntity } from './offer-request/offer-request-message.entity';
import { ClientPotentialQueryEntity } from './client-potential-query/client-potential-query.entity';
import { ClientAnalysEntity } from './client-analys/client-analys.entity';
import { DashOraProductMoveStatusEntity } from './dash-ora-product-move/dash-ora-product-move-status.entity';
import { DashOraProductMoveEntity } from './dash-ora-product-move/dash-ora-product-move.entity';
import { DashPdzStatusEntity } from './dash-pdz/dash-pdz-status.entity';
import { DashPdzEntity } from './dash-pdz/dash-pdz.entity';
import { StoPostEntity } from './sto-post/sto-post.entity';
import { StoRepairJobEntity } from './sto-repair-job/sto-repair-job.entity';
import { StoRepairStageEntity } from './sto-repair-job/sto-repair-stage.entity';
import { UserAccessDivisionEntity } from './user/user-access-division.entity';

// Массив всех сущностей для использования в MikroOrmModule.forFeature
export const ALL_ENTITIES = [
	CallProviderEntity,
	UserEntity,
	UserExtEntity,
	ContractorEntity,
	Brand1cEntity,
	ClientEntity,
	AddressEntity,
	ClientAddressEntity,
	ClientContractorEntity,
	ClientContactEntity,
	ClientAccountEntity,
	CompanyEntity,
	CompanyStatusEntity,
	ContactEntity,
	ContactPhoneEntity,
	SectionEntity,
	BrandEntity,
	DiscountEntity,
	DepartmentEntity,
	ProductEntity,
	Product1cEntity,
	ProductTypeEntity,
	ProductImageEntity,
	OfferEntity,
	DepartmentMapEntity,
	PartnerPeriodTypeEntity,
	PartnerPeriodMapEntity,
	DiscountBrandEntity,
	AccountEntity,
	RealizationEntity,
	RealizationProductEntity,
	CallEntity,
	CallStatusEntity,
	ClientResponsibleMonthHistoryEntity,
	MeetingEntity,
	ClientResponsibleReportEntity,
	AvitoAdsEntity,
	LeadEntity,
	AvitoLocationsEntity,
	OrderEntity,
	ItemEntity,
	HitEntity,
	ComponentEntity,
	RoleEntity,
	ComponentUserEntity,
	ComponentRoleEntity,
	RuleEntity,
	UserRuleEntity,
	RoleRuleEntity,
	ModuleEntity,
	BasketEntity,
	KitEntity,
	KitMainEntity,
	ItemStatusEntity,
	AlternativeEntity,
	AlternativeGroupEntity,
	ComplexReplaceEntity,
	ComplexReplaceProductEntity,
	ComplexReplaceImageEntity,
	AssociatedEntity,
	LoyaltyEntity,
	LoyaltyBrandRateEntity,
	LoyaltyProductEntity,
	LoyaltyProductImagesEntity,
	LoyaltyProductOrderEntity,
	SessionEntity,
	ProductPriceEntity,
	UserTgEntity,
	BonusPersonEntity,
	BonusPersonBrandRateEntity,
	BonusPersonDepartmentEntity,
	BonusPersonRewardEntity,
	BonusPromocodeEntity,
	BonusRewardTypeEntity,
	BonusWithdrawEntity,
	TaskEntity,
	TaskTypeEntity,
	TaskCommentEntity,
	ClientStatDayEntity,
	TokenEntity,
	RefundRequestEntity,
	RefundRequestProductsEntity,
	RefundRequestReasonEntity,
	RefundRequestStatusEntity,
	RefundRequestChatMessageEntity,
	RefundRequestChatMessageAttachmentEntity,
	RefundBrandResponsibleEntity,
	RefundDocumentEntity,
	RefundBrandDocumentEntity,
	OffersOutgoingEntity,
	OutboxTaskEntity,
	WarehouseEntity,
	LoyaltyRewardEntity,
	PriceListEntity,
	PriceTypeEntity,
	MultiplicitySaleTemplateEntity,
	CurrencyEntity,
	EmployeOnecEntity,
	DocumentOnecEntity,
	DocumentTypeEntity,
	PriceListUploadEntity,
	PriceListUploadProductEntity,
	EmailWatcherStateEntity,
	CatalogLevelEntity,
	CatalogProductEntity,
	UserTableFilterEntity,
	ClientHistoryEntity,
	ClientInfoEntity,
	TypeServiceEntity,
	ClientTypeServiceEntity,
	Bitrix24TokenEntity,
	HitOfferEntity,
	HitCatalogEntity,
	OrderOnecStatusEntity,
	FileEntity,
	OfferRequestEntity,
	OfferRequestItemEntity,
	OfferRequestMessageEntity,
	ClientPotentialQueryEntity,
	ClientAnalysEntity,
	DashOraProductMoveStatusEntity,
	DashOraProductMoveEntity,
	DashPdzStatusEntity,
	DashPdzEntity,
	StoPostEntity,
	StoRepairJobEntity,
	StoRepairStageEntity,
	UserAccessDivisionEntity,
	StatusDebtEntity,
];
