import {Entity, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/core';

import {PriceStatusEntity} from './price-status.entity';


import {PriceTypeEntity} from './price-type.entity';
import {MultiplicitySaleTemplateEntity} from "./multiplicity-sale-template.entity";
import {PartnerEntity} from "../entity/partner.entity";


@Entity({schema: 'prdt', tableName: 'price'})
export class PriceListEntity {


  @PrimaryKey({columnType: 'int8'})
  id!: number;

  @Property({length: 6, nullable: true, defaultRaw: 'now()', fieldName: 'dc'})
  dateCreate?: Date;

  // @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  // dm?: Date;

  @Property({length: 6, nullable: false, default: 'Nw', fieldName: 'status'})
  status!: string;


  // @ManyToOne({entity: () => Supplier, nullable: true})
  // supplier?: Supplier;

  // @ManyToOne({entity: () => Location, nullable: true})
  // location?: Location;

  // @ManyToOne({entity: () => DCurrency, fieldName: 'currency_id', index: 'price_idx_currency'})
  // currencyId!: DCurrency;

  // @Property({length: 6, nullable: true})
  // recalcDate?: Date;

  @Property({columnType: 'int2', nullable: true})
  deliveryDays: number | null;

  @Property({columnType: 'numeric', defaultRaw: '1', nullable: false})
  coef: number | null;


  @Property({length: 150, nullable: false})
  name: string;

  // @Property({fieldName: 'code_1c', length: 50, nullable: true})
  // code1c?: string;

  // @Property({columnType: 'int2', default: 999})
  // updateDays: number = 999;

  @Property({nullable: true})
  trusted?: boolean;

  // @Property({columnType: 'text', nullable: true})
  // uploadParams?: string;
  //
  // @Property({columnType: 'json', nullable: true})
  // json?: any;

  // @Property({nullable: true})
  // partnerId?: number;

  @ManyToOne({entity: () => PartnerEntity, nullable: false, fieldName: 'partner_id'})
  department!: PartnerEntity;

  // @Property({length: 10, nullable: true})
  // priceCode1c?: string;

  @ManyToOne({entity: () => PriceTypeEntity, fieldName: 'type', nullable: false})
  type: PriceTypeEntity;

  // @Property({columnType: 'numeric', nullable: true})
  // currencyValue?: string;
  //
  // @Property({columnType: 'numeric', nullable: true})
  // coefAd?: string;
  //
  // @Property({nullable: true})
  // shipmentPerc?: number;
  //
  // @Property({nullable: true})
  // expirPerc?: number;
  //
  // @Property({nullable: true})
  // expirPeriod?: number;

  @Property({columnType: 'int2', nullable: true, default: 100})
  deliveryProb?: number = 100;

  @Property({nullable: true, default: 5})
  deliveryProbId?: number = 5;

  // @ManyToOne({entity: () => Company, nullable: true})
  // company?: Company;

  // @Property({default: false})
  // reserveOn: boolean = false;

  // @Property({default: false})
  // queryStock: boolean = false;

  @Property({columnType: 'numeric', nullable: true})
  minSum?: string;

  // @Property({length: 8, nullable: true})
  // warehouseCode?: string;

  /* @deprecated */
  @ManyToOne({entity: () => MultiplicitySaleTemplateEntity, defaultRaw: '1'})
  multiplicitySaleTemplate!: MultiplicitySaleTemplateEntity;

  // @ManyToOne({
  //     entity: () => Warehouse, nullable:
  //       true
  //   }
  // )
  // warehouse ?: Warehouse;
}
