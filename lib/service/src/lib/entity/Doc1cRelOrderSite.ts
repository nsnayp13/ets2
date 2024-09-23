import {Entity, ManyToOne, PrimaryKey} from '@mikro-orm/core';
import {Order} from './Order';
import {Partner} from './Partner';

@Entity({tableName: 'doc_1c_rel_order_site'})
export class Doc1cRelOrderSite {
  @PrimaryKey()
  rtref!: Buffer;

  @PrimaryKey()
  docId!: Buffer;

@ManyToOne({entity: () => Order,, nullable:
  true
}

)
order ? : Order;

@ManyToOne({entity: () => Partner,, nullable:
true
})
siteDepartment ? : Partner;
}
