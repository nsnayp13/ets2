import {Entity as E, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Entity} from './Entity';
import {EntityParamType} from './EntityParamType';

@E()
export class EntityParam {
  @PrimaryKey()
  id!: number;

  @Unique({name: 'entity_param_idx1'})
  @Property({length: 255})
  name!: string;

  @ManyToOne({entity: () => EntityParamType,})
  entityParamType!: EntityParamType;

  @Property({columnType: 'text'})
  description!: string;

@ManyToOne({entity: () => Entity,, nullable:
  true
}

)
entity ? : Entity;

@Property({nullable: true})
moduleIds ? : string[];
}
