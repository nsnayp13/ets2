import { Entity, PrimaryKey, Unique } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class PhoneDeprecated {
  @Unique({ name: 'phone_number_uniq' })
  @PrimaryKey({ columnType: 'int8' })
  number!: string;
}
