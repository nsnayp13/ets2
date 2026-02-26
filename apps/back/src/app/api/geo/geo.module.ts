import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { EnvConfigModule } from '@ets/config';
import { ServiceModule } from '@ets/service';
import { GeoController } from './geo.controller';
import { GeoService } from './geo.service';
import { DepartmentOutputMapper } from '../department/department-output.mapper';

@Module({
	imports: [HttpModule, EnvConfigModule, ServiceModule],
	controllers: [GeoController],
	providers: [GeoService, DepartmentOutputMapper],
	exports: [GeoService],
})
export class GeoModule {}
