import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {DocumentType} from './DocumentType';
import {Partner} from './Partner';
import {Requisite} from './Requisite';
import {UserEntity} from './UserEntity';
import {Warehouse_Public as Warehouse} from './Warehouse_public';

@Entity()
@Unique({name: 'document_1c_idx', properties: ['documentType', 'idrref1c']})
export class Document {
  [OptionalProps]?: 'markDel' | 'signedDocReceived';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({columnType: 'int8'})
  version!: string;

  @ManyToOne({entity: () => DocumentType})
  documentType!: DocumentType;

  @Property({default: false})
  markDel: boolean = false;

  @Property({length: 6})
  date!: Date;

  @Property()
  number!: string;

  @Property()
  posted!: boolean;

@ManyToOne({entity: () => UserEntity,, nullable:
  true
}

)
user ? : UserEntity;

@Property({columnType: 'numeric', nullable: true})
sumDoc ? : string;

@ManyToOne({entity: () => Document,, nullable:
true
})
parentDocument ? : Document;

@Property({nullable: true})
incomingDocNumber ? : string;

@Property({length: 6, nullable: true})
incomingDocDate ? : Date;

@ManyToOne({entity: () => Partner, nullable: true})
department ? : Partner;

@ManyToOne({entity: () => Requisite,, nullable:
true
})
contractor ? : Requisite;

@ManyToOne({entity: () => CompanyDepartment,, nullable:
true
})
companyDepartment ? : CompanyDepartment;

@Property({fieldName: 'idrref_1c', columnType: 'uuid'})
idrref1c!
:
string;

@ManyToOne({
  entity: () => Partner,
  fieldName: 'department_1c_id',


  nullable: true,
})
department1c ? : Partner;

@Property({default: false})
signedDocReceived
:
boolean = false;

@ManyToOne({entity: () => Warehouse,, nullable:
true
})
warehouse ? : Warehouse;

@ManyToOne({entity: () => Document,, nullable:
true
})
dealDocument ? : Document;

@Property({columnType: 'ltree', nullable: true})
lvl ? : unknown;
}
