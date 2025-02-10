import { PartialType } from '@nestjs/mapped-types';
import { CreateLeadDto } from './create-lead.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { LEAD_STATUS } from '../entities/lead-status.enum';

export class UpdateLeadDto extends PartialType(CreateLeadDto) {}
