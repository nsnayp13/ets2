import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AccountEntity } from '@ets/service';
import { ExtApiController } from './ext-api.controller';
import { ExtApiService } from './ext-api.service';
import { ExtApiAuthGuard } from './ext-api-auth.guard';
import { KeyEncodeService } from './key-encode.service';
@Module({
	imports: [
		ServiceModule,
		MikroOrmModule.forFeature([AccountEntity]),
	],
	controllers: [ExtApiController],
	providers: [ExtApiService, ExtApiAuthGuard, KeyEncodeService],
})
export class ExtApiModule {}
