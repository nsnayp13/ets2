import { Scalar, CustomScalar } from '@nestjs/graphql';
import { Kind, ValueNode } from 'graphql';

@Scalar('BigInt')
export class BigIntScalar implements CustomScalar<string, number> {
	description = 'BigInt custom scalar type';

	parseValue(value: string | number): number {
		// Принимаем как строку или число, возвращаем число
		if (typeof value === 'number') {
			return value;
		}
		if (typeof value === 'string') {
			const parsed = parseInt(value, 10);
			if (isNaN(parsed)) {
				throw new Error('Invalid BigInt value');
			}
			return parsed;
		}
		throw new Error('Invalid BigInt value');
	}

	serialize(value: number): string {
		// При сериализации возвращаем как строку для безопасности
		return value.toString();
	}

	parseLiteral(ast: ValueNode): number {
		if (ast.kind === Kind.INT || ast.kind === Kind.STRING) {
			const value = parseInt(ast.value, 10);
			if (isNaN(value)) {
				throw new Error('Invalid BigInt value');
			}
			return value;
		}
		throw new Error('Invalid BigInt value');
	}
}
