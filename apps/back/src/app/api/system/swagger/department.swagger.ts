import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

export const DepartmentSwagger = {
	controller: () => applyDecorators(ApiTags('Department (Partner)')),

	findAll: () => applyDecorators(ApiOperation({ summary: 'Получить все подразделения' })),
};
