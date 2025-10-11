import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { GraphQLResolveInfo } from 'graphql';

export const ResolveFields = createParamDecorator((data: unknown, context: ExecutionContext) => {
	const ctx = GqlExecutionContext.create(context);
	const info = ctx.getInfo<GraphQLResolveInfo>();

	// Получаем все запрашиваемые поля
	const selections = info.fieldNodes[0].selectionSet?.selections || [];
	const requestedFields = selections
		.filter(selection => selection.kind === 'Field')
		.map(selection => selection.name.value);

	return requestedFields;
});

/**
 * Типизированная версия декоратора ResolveFields
 * @param type - тип объекта, ключи которого нужно получить
 */
export function ResolveFieldsTyped<T>(): ParameterDecorator {
	return createParamDecorator((data: unknown, context: ExecutionContext): (keyof T)[] => {
		const ctx = GqlExecutionContext.create(context);
		const info = ctx.getInfo<GraphQLResolveInfo>();

		// Получаем все запрашиваемые поля
		const selections = info.fieldNodes[0].selectionSet?.selections || [];
		const requestedFields = selections
			.filter(selection => selection.kind === 'Field')
			.map(selection => selection.name.value);

		return requestedFields as (keyof T)[];
	})();
}

/**
 * Декоратор для проверки наличия конкретного поля в запросе
 * @param fieldName - имя поля для проверки
 */
export const HasField = (fieldName: string) =>
	createParamDecorator((data: unknown, context: ExecutionContext) => {
		const ctx = GqlExecutionContext.create(context);
		const info = ctx.getInfo<GraphQLResolveInfo>();

		const selections = info.fieldNodes[0].selectionSet?.selections || [];
		return selections.some(
			selection => selection.kind === 'Field' && selection.name.value === fieldName,
		);
	});

export type FieldsOf<T> = (keyof T)[];
