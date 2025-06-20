import {
	Collection,
	Entity,
	Index,
	OneToMany,
	OneToOne,
	OptionalProps,
	Property,
	Ref,
} from '@mikro-orm/core';
import { Kit } from './Kit';
import { Product } from './Product';

@Entity({ schema: 'prdt' })
export class KitMain {
	[OptionalProps]?: 'isVisible';

	@OneToOne({ entity: () => Product, primary: true, ref: true })
	kit!: Ref<Product>;

	@Index({ name: 'kit_main_idx' })
	@Property({ default: true })
	isVisible: boolean = true;

	@OneToMany(() => Kit, item => item.kitMain)
	kitParts = new Collection<Kit>(this);
}
