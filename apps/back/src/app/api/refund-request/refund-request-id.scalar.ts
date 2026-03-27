import { CustomScalar, Scalar } from '@nestjs/graphql';
import { Kind, ValueNode } from 'graphql';
import type { RefundRequestId } from '@ets/service';

@Scalar('RefundRequestId')
export class RefundRequestIdScalar implements CustomScalar<RefundRequestId, RefundRequestId> {
	description = 'RefundRequestId custom scalar type';

	parseValue(value: string | number | bigint): RefundRequestId {
		return this.normalize(value);
	}

	serialize(value: RefundRequestId): number {
		return this.normalize(value as number | bigint);
	}

	parseLiteral(ast: ValueNode): RefundRequestId {
		if (ast.kind === Kind.INT || ast.kind === Kind.STRING) {
			return this.normalize(ast.value);
		}

		throw new Error('Invalid RefundRequestId value');
	}

	private normalize(value: string | number | bigint): RefundRequestId {
		if (typeof value === 'number') {
			if (Number.isInteger(value)) {
				return value;
			}
			throw new Error('Invalid RefundRequestId value');
		}

		if (typeof value === 'bigint') {
			const normalized = Number(value);
			if (Number.isSafeInteger(normalized)) {
				return normalized;
			}
			throw new Error('RefundRequestId is out of safe integer range');
		}

		const parsed = Number.parseInt(value, 10);
		if (Number.isInteger(parsed)) {
			return parsed;
		}

		throw new Error('Invalid RefundRequestId value');
	}
}
