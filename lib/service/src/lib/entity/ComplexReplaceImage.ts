import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {ComplexReplace} from './ComplexReplace';

@Entity({schema: 'prdt'})
export class ComplexReplaceImage {
  @PrimaryKey()
  id!: number;

  @ManyToOne({
    entity: () => ComplexReplace,
    fieldName: 'complex_replace_id',

    index: 'complex_replace_image_idx',
  })
  complexReplaceId!: ComplexReplace;

  @Property({length: 255})
  imagePath!: string;
}
