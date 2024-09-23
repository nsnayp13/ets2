import {
  Collection,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  OptionalProps,
  PrimaryKey,
  Property,
  Ref,
  Unique,
} from '@mikro-orm/core';
// import {swaggerClass, swaggerProperty} from 'koa-swagger-decorator';
import {Partner} from './Partner';
import {RealizationProduct} from './RealizationProduct';
import {Requisite} from './Requisite';

// @swaggerClass()
@Entity({schema: 'ordr'})
@Unique({name: 'realization_idx'})
export class Realization {
  [OptionalProps]?: 'invoiceReceived';

  // @swaggerProperty({type: 'string', required: true})
  @Index({name: 'realization_idx1'})
  @Property({columnType: 'bpchar', length: 8})
  contractorCode!: unknown;

  // @swaggerProperty({type: 'string', required: true})
  @Index({name: 'realization_idx2'})
  @Property({length: 6})
  period!: Date;

  // @swaggerProperty({type: 'string', required: true})
  @Property({columnType: 'numeric'})
  debit!: string;

  // @swaggerProperty({type: 'boolean', required: true})
  @Index({name: 'realization_idx4'})
  @Property()
  isPaid!: boolean;

  // @swaggerProperty({type: 'string', required: true})
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  // @swaggerProperty({type: 'string', required: true})
  @Property({length: 255})
  businessTrans!: string;

// @swaggerProperty({type: 'string', required: true})
  @ManyToOne({
      entity: () => Partner, nullable:
        true
      ,
      ref: true
    }
  )
  partner ?: Ref<Partner>;

// @swaggerProperty({type: 'string', required: true})
// @Index({name: 'realization_idx3'})
  @Property({nullable: true})
  datePayment ?: Date;

// @swaggerProperty({type: 'string', required: true})
  @Property({length: 250, nullable: true})
  docName ?: string;

// @swaggerProperty({type: 'string', required: true})
  @Property({nullable: true})
  authorId ?: number;

// @swaggerProperty({type: 'boolean', required: true})
  @Property({default: false})
  invoiceReceived
    :
    boolean = false;

// @Exclude()
// @swaggerProperty({type: 'string', required: true})
  @ManyToOne({
    entity: () => Requisite, ref:
      true
  })
  contractor!
    :
    Ref<Requisite>;

// @Exclude()
  @OneToMany(() => RealizationProduct, (product) => product.realization, {
    // serializer: async (value: Collection<RealizationProduct>) => {
    //   // console.log(value);
    //   // const a = await (await value.loadItems()).map((v) => v.id);
    //   // console.log(a);
    //   // return a;
    //   return [1, 2];
    // },
    // serializedName: 'realizationProducts',
  })
  realizationProducts = new Collection<RealizationProduct>(this);

// @Formula('sum(debit)')
// sum?: number;
}
