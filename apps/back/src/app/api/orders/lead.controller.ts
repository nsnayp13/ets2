import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { LeadService } from '@ets/service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadSwagger } from './swagger/lead.swagger';

@LeadSwagger.controller()
@Controller('lead')
export class LeadController {
	constructor(private readonly leadService: LeadService) {}

	@LeadSwagger.create()
	@Post()
	create(@Body() createLeadDto: CreateLeadDto) {
		return this.leadService.create(createLeadDto);
	}

	@LeadSwagger.findAll()
	@Get()
	findAll() {
		return this.leadService.findAll();
	}

	@LeadSwagger.findOne()
	@Get(':id')
	findOne(@Param('id') id: number) {
		return this.leadService.findOne(id);
	}

	@LeadSwagger.update()
	@Patch(':id')
	update(@Param('id') id: number, @Body() updateLeadDto: UpdateLeadDto) {
		return this.leadService.update(id, updateLeadDto);
	}

	@LeadSwagger.remove()
	@Delete(':id')
	remove(@Param('id') id: number) {
		return this.leadService.remove(id);
	}
}
