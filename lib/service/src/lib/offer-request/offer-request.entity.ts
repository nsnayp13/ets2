import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';
import { BasketEntity } from '../order/basket.entity';
import { OrderEntity } from '../order/order.entity';
import { UserEntity } from '../user/user.entity';
import { OfferRequestItemEntity } from './offer-request-item.entity';
import { OfferRequestMessageEntity } from './offer-request-message.entity';
import { OfferRequestRepository } from './offer-request.repository';
import { OfferRequestStatus } from './offer-request.types';

@Entity({ schema: 'public', tableName: 'offer_request', repository: () => OfferRequestRepository })
export class OfferRequestEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 150, nullable: true })
	title?: string;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_create',
	})
	dateCreate!: Date;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_modified',
		onUpdate: () => new Date(),
	})
	dateModified!: Date;

	@ManyToOne({
		entity: () => AccountEntity,
		nullable: false,
		fieldName: 'account_id',
	})
	account!: AccountEntity;

	@ManyToOne({
		entity: () => UserEntity,
		nullable: false,
		fieldName: 'user_id',
	})
	user!: UserEntity;

	@OneToOne({
		entity: () => BasketEntity,
		nullable: false,
		fieldName: 'basket_id',
		unique: true,
	})
	basket!: BasketEntity;

	@OneToOne({
		entity: () => OrderEntity,
		nullable: true,
		fieldName: 'order_id',
		unique: true,
	})
	order?: OrderEntity | null;

	@Property({ columnType: 'text', default: OfferRequestStatus.DRAFT })
	status!: OfferRequestStatus;

	@OneToMany(() => OfferRequestItemEntity, item => item.offerRequest)
	items = new Collection<OfferRequestItemEntity>(this);

	@OneToMany(() => OfferRequestMessageEntity, message => message.offerRequest)
	messages = new Collection<OfferRequestMessageEntity>(this);
}
