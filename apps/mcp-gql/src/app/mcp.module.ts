import { Module } from '@nestjs/common';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
import { configModule, EnvConfigModule } from '@ets/config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { ServiceModule } from '@ets/service';
import { McpController } from './mcp.controller';
import { McpService } from './mcp.service';

@Module({
  imports: [
    configModule,
    EnvConfigModule,
    MikroOrmModule.forRootAsync({
      driver: PostgreSqlDriver,
      imports: [DataBaseModule],
      inject: [DatabaseConfig],
      useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
    }),
    ServiceModule,
  ],
  controllers: [McpController],
  providers: [McpService],
})
export class McpModule {}
