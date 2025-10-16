import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductTypeRepository } from './product-type.repository';

@Entity({ schema: 'prdt', tableName: 'product_type', repository: () => ProductTypeRepository })
export class ProductTypeEntity {
	@PrimaryKey({ columnType: 'int2' })
	id!: number;

	@Property({ length: 100 })
	name!: string;

	// @Property({nullable: true})
	// description?: string;
	//
	// @Unique({name: 'product_type_code_1c_key'})
	// @Property({fieldName: 'code_1c', length: 10})
	// code1c!: string;
	//
	// @ManyToOne({entity: () => ProductView,})
	// productView!: ProductView;
	//
	// @Unique({name: 'product_type_idref_1c_key'})
	// @Property({fieldName: 'idref_1c', columnType: 'uuid'})
	// idref1c!: string;
	//
	// @Property({default: true})
	// syncProduct: boolean = true;
}
