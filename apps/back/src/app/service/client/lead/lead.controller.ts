import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { LeadService } from './lead.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

@ApiTags('Lead')
@Controller('lead')
export class LeadController {
	constructor(private readonly leadService: LeadService) {}

	@Post()
	@ApiOperation({ summary: 'Создать лид' })
	create(@Body() createLeadDto: CreateLeadDto) {
		return this.leadService.create(createLeadDto);
	}

	@Get()
	@ApiOperation({ summary: 'Получить все лиды' })
	findAll() {
		return this.leadService.findAll();
	}

	@Get(':id')
	@ApiOperation({ summary: 'Получить лид по ID' })
	findOne(@Param('id') id: number) {
		return this.leadService.findOne(id);
	}

	@Patch(':id')
	@ApiOperation({ summary: 'Обновить лид' })
	update(@Param('id') id: number, @Body() updateLeadDto: UpdateLeadDto) {
		return this.leadService.update(id, updateLeadDto);
	}

	@Delete(':id')
	@ApiOperation({ summary: 'Удалить лид' })
	remove(@Param('id') id: number) {
		return this.leadService.remove(id);
	}
}
