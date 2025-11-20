import { Scalar, CustomScalar } from '@nestjs/graphql';
import { Kind, ValueNode } from 'graphql';

@Scalar('JSON', () => Object)
export class GraphQLJSONScalar implements CustomScalar<unknown, unknown> {
	description = 'JSON custom scalar type';

	parseValue(value: unknown): unknown {
		// При получении значения из переменных, возвращаем как есть
		return value;
	}

	serialize(value: unknown): unknown {
		// При сериализации возвращаем как есть
		return value;
	}

	parseLiteral(ast: ValueNode): unknown {
		// Парсим литералы GraphQL в JSON
		switch (ast.kind) {
			case Kind.STRING:
				try {
					return JSON.parse(ast.value);
				} catch {
					return ast.value;
				}
			case Kind.INT:
				return parseInt(ast.value, 10);
			case Kind.FLOAT:
				return parseFloat(ast.value);
			case Kind.BOOLEAN:
				return ast.value;
			case Kind.NULL:
				return null;
			case Kind.LIST:
				return ast.values.map(v => this.parseLiteral(v));
			case Kind.OBJECT: {
				const obj: Record<string, unknown> = {};
				for (const field of ast.fields) {
					obj[field.name.value] = this.parseLiteral(field.value);
				}
				return obj;
			}
			default:
				return null;
		}
	}
}
