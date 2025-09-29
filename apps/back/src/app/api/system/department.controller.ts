import { Controller, Get } from '@nestjs/common';
import { DepartmentService } from '@ets/service';
import { DepartmentSwagger } from './swagger/department.swagger';

@DepartmentSwagger.controller()
@Controller('department')
export class DepartmentController {
	constructor(private readonly departmentService: DepartmentService) {}

	@DepartmentSwagger.findAll()
	@Get()
	findAll() {
		return this.departmentService.findAll();
	}
}
