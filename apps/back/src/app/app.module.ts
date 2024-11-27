import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { microOrmConfigProd } from '@ets/db-config';
import { CallProviderService, Service, UserExtService, UserService } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { RedisConfig } from '@ets/config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { UserController } from './user/user.controller';
import { UserExtController } from './user-ext/user-ext.controller';
import { CallProviderController } from './call-provider/call-provider.controller';

@Module({
  imports: [
    //MikroOrmModule.forRoot({...microOrmConfigDb11, ...{registerRequestContext: false, contextName: 'db11'}}),
    MikroOrmModule.forRoot({ ...microOrmConfigProd }),
    // MikroOrmModule.forMiddleware(),
    BullModule.forRoot({
      connection: {
        ...RedisConfig,
      },
    }),
    BullModule.registerQueue({
      name: 'TELEGRAM',
    }),
  ],
  controllers: [
    AppController,
    UserController,
    UserExtController,
    CallProviderController,
  ],
  providers: [Service, AppService, UserService, UserExtService, CallProviderService],
})
export class AppModule {}
