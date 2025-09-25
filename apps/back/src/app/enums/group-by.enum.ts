import { registerEnumType } from '@nestjs/graphql';

export enum GroupBy {
	AUTHOR = 'authorId',
	MONTH = 'month',
	BRAND = 'brandId',
	PRODUCT = 'productId',
	DEPARTMENT = 'departmentId',
	DAY = 'day',
	YEAR = 'year',
	GROUP = 'groupId',
}

registerEnumType(GroupBy, {
	name: 'GroupBy',
	description: 'Поля для группировки отчетов',
});
