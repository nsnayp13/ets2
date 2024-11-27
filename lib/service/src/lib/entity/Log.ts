import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Company} from './Company';
import {Customer} from './Customer';
import {LogSourceChange} from './LogSourceChange';
import {UserEntity} from './UserEntity';

@Entity({schema: 'cstmr'})
export class Log {
  [OptionalProps]?: 'logSourceChange' | 'timestamp';

  @PrimaryKey()
  id!: number;

  @Property({length: 100, nullable: true})
  key?: string;

@ManyToOne({entity: () => UserEntity,, nullable:
  true
,
  index: 'log_idx'
}

)
user ? : UserEntity;

@Property({length: 300, nullable: true})
valueFrom ? : string;

@Property({length: 300, nullable: true})
valueTo ? : string;

@Property({length: 6, defaultRaw: 'now()'})
timestamp!
:
Date;

@ManyToOne({entity: () => Customer,, nullable:
true, index
:
'log_idx2'
})
customer ? : Customer;

@Property({columnType: 'text', nullable: true})
description ? : string;

@ManyToOne({entity: () => Company,, nullable:
true, index
:
'log_idx1'
})
company ? : Company;

@ManyToOne({entity: () => LogSourceChange,, defaultRaw:
'1'
})
logSourceChange!
:
LogSourceChange;
}
