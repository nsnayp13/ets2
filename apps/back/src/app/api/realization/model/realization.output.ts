import { ObjectType, Field, Int, Float } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Realization Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class RealizationOutput {
	@Field(() => BigIntScalar)
	id: number;

	@Field(() => Date)
	period: Date;

	@Field(() => Float)
	debit: number;

	@Field(() => Boolean)
	isPaid: boolean;

	@Field({ nullable: true })
	docName?: string | null;

	@Field(() => Date, { nullable: true })
	datePayment?: Date | null;

	@Field(() => Int, { nullable: true })
	departmentId?: number | null;

	@Field(() => Int, { nullable: true })
	authorId?: number | null;

	@Field(() => Int, { nullable: true })
	contractorId?: number | null;

	@Field(() => Int, { nullable: true })
	clientId?: number | null;

	/** GUID документа реализации в 1С (Ref_Key). */
	@Field({ nullable: true })
	onecId?: string | null;

	/** Сумма себестоимости по позициям (resolve через DataLoader) */
	@Field(() => Float, { nullable: true })
	cost?: number | null;
}
