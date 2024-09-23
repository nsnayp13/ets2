import {Entity, ManyToOne, PrimaryKey} from '@mikro-orm/core';
import {Partner} from './Partner';

@Entity()
export class DocDepartmentBySite {
  @PrimaryKey()
  rtref!: Buffer;

  @PrimaryKey()
  docId!: Buffer;

  @ManyToOne({entity: () => Partner,})
  department!: Partner;
}
