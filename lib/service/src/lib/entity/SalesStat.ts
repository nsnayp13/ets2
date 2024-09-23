import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class SalesStat {
  @PrimaryKey({ columnType: 'int8', nullable: true })
  idA?: string;

  @Property({ fieldName: 'Бренд', length: 100, nullable: true })
  Бренд?: string;

  @Property({ fieldName: 'Номер', length: 50, nullable: true })
  Номер?: string;

  @Property({ fieldName: 'Наименование', length: 255, nullable: true })
  Наименование?: string;

  @Property({ fieldName: 'Кол-во продано', columnType: 'numeric', nullable: true })
  Колвопродано?: string;

  @Property({ fieldName: 'Сумма', columnType: 'numeric', nullable: true })
  Сумма?: string;

  @Property({ fieldName: 'Себестоимость', columnType: 'numeric', nullable: true })
  Себестоимость?: string;

  @Property({ fieldName: 'Кол-во покупателей', columnType: 'int8', nullable: true })
  Колвопокупателей?: string;

  @Property({ fieldName: 'Кол-во компаний', columnType: 'int8', nullable: true })
  Колвокомпаний?: string;

  @Property({ fieldName: 'Наценка', columnType: 'numeric', nullable: true })
  Наценка?: string;

  @Property({ fieldName: 'Текущее наличие', columnType: 'numeric', nullable: true })
  Текущееналичие?: string;

  @Property({ fieldName: 'Текущая сумма наличия', columnType: 'numeric', nullable: true })
  Текущаясумманаличия?: string;

  @Property({ fieldName: 'Дней в периоде', nullable: true })
  Днейвпериоде?: number;

  @Property({ fieldName: 'Дней с наличием', columnType: 'numeric', nullable: true })
  Днейсналичием?: string;

  @Property({ nullable: true })
  minqty?: number;

  @Property({ nullable: true })
  idAllNum?: number;

  @Property({ columnType: 'bpchar', length: 8, nullable: true })
  warehouseCode?: unknown;

  @Property({ fieldName: 'Склад', length: 50, nullable: true })
  Склад?: string;

  @Property({ columnType: 'bpchar', length: 1, nullable: true })
  iccP?: unknown;

  @Property({ columnType: 'bpchar', length: 1, nullable: true })
  iccC?: unknown;

  @Property({ columnType: 'bpchar', length: 1, nullable: true })
  icc?: unknown;
}
