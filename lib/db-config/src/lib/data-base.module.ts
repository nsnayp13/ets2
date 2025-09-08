import { DatabaseConfig } from './mikro-orm-dev.config';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
	providers: [DatabaseConfig],
	exports: [DatabaseConfig],
})
export class DataBaseModule {}
