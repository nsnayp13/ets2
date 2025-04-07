import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DepartmentService } from './department.service';

@ApiTags('Department (Partner)')
@Controller('department')
export class DepartmentController {
	constructor(private readonly departmentService: DepartmentService) {}

	@Get()
	@ApiOperation({ summary: 'Получить все подразделения' })
	findAll() {
		return this.departmentService.findAll();
	}
}
