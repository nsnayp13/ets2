import { OrderID } from '@ets/service';
import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

/**
 * Order Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class OrderOutput {
	@Field(() => Int)
	id: OrderID;

	@Field({ nullable: true })
	dateCreate?: Date;

	@Field({ nullable: true })
	comment?: string;

	/** Совпадает с nullable `idref_1c` в БД — у части заказов нет UUID из 1С. */
	@Field({ nullable: true })
	uuid?: string | null;

	@Field(() => Int)
	accountId!: number;

	@Field(() => Float, { nullable: true })
	sum?: number;
}
