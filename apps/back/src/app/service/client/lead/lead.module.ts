import { Module } from '@nestjs/common';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import { LeadEntity } from './entities/lead.entity';

@Module({
	imports: [
		MikroOrmModule.forFeature([LeadEntity]),
		MikroOrmModule.forRoot({ ...microOrmConfigDev }),
	],
	controllers: [LeadController],
	providers: [LeadService],
})
export class LeadModule {}
