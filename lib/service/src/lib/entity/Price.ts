import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Company} from './Company';
import {DCurrency} from './DCurrency';
import {DPriceStatus} from './DPriceStatus';
import {Location} from './Location';
import {MultiplicitySaleTemplate} from './MultiplicitySaleTemplate';
import {PriceType} from './PriceType';
import {Supplier} from './Supplier';
import {Warehouse} from './Warehouse';

@Entity({schema: 'prdt'})
export class Price {
  [OptionalProps]?:
    | 'coef'
    | 'loadTaskType'
    | 'multiplicitySaleTemplate'
    | 'queryStock'
    | 'reserveOn'
    | 'status'
    | 'updateDays';

  @PrimaryKey({columnType: 'int8'})
  id!: number;

  @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  dc?: Date;

  @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  dm?: Date;

  @ManyToOne({entity: () => DPriceStatus, fieldName: 'status', default: 'Nw'})
  status!: DPriceStatus;

  @ManyToOne({entity: () => Supplier, nullable: true})
  supplier?: Supplier;

  @ManyToOne({entity: () => Location, nullable: true})
  location?: Location;

  @ManyToOne({entity: () => DCurrency, fieldName: 'currency_id', index: 'price_idx_currency'})
  currencyId!: DCurrency;

  @Property({length: 6, nullable: true})
  recalcDate?: Date;

  @Property({columnType: 'int2', nullable: true})
  deliveryDays?: number;

  @Property({columnType: 'numeric', defaultRaw: '1'})
  coef!: string;

  @Unique({name: 'uk_price_name'})
  @Property({length: 150})
  name!: string;

  @Property({fieldName: 'code_1c', length: 50, nullable: true})
  code1c?: string;

  @Property({columnType: 'int2', default: 999})
  updateDays: number = 999;

  @Property({nullable: true})
  trusted?: boolean;

  @Property({columnType: 'text', nullable: true})
  uploadParams?: string;

  @Property({columnType: 'json', nullable: true})
  json?: any;

  @Property({nullable: true})
  partnerId?: number;

  @Property({length: 10, nullable: true})
  priceCode1c?: string;

  @ManyToOne({entity: () => PriceType, fieldName: 'type', nullable: true})
  type?: PriceType;

  @Property({columnType: 'numeric', nullable: true})
  currencyValue?: string;

  @Property({columnType: 'numeric', nullable: true})
  coefAd?: string;

  @Property({nullable: true})
  shipmentPerc?: number;

  @Property({nullable: true})
  expirPerc?: number;

  @Property({nullable: true})
  expirPeriod?: number;

  @Property({columnType: 'int2', nullable: true, default: 100})
  deliveryProb?: number = 100;

  @Property({nullable: true, default: 5})
  deliveryProbId?: number = 5;

  @ManyToOne({entity: () => Company, nullable: true})
  company?: Company;

  @Property({default: false})
  reserveOn: boolean = false;

  @Property({default: false})
  queryStock: boolean = false;

  @Property({columnType: 'numeric', nullable: true})
  minSum?: string;

  // @Property({length: 8, nullable: true})
  // warehouseCode?: string;

  @ManyToOne({entity: () => MultiplicitySaleTemplate, defaultRaw: '1'})
  multiplicitySaleTemplate!: MultiplicitySaleTemplate;

  @ManyToOne({
      entity: () => Warehouse, nullable:
        true
    }
  )
  warehouse ?: Warehouse;
}
