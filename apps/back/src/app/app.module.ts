import {Module} from '@nestjs/common';
import {AppController} from './app.controller';
import {AppService} from './app.service';
import {microOrmConfigDev} from "@ets/db-config";

import {BullModule} from "@nestjs/bullmq";
import {RedisConfig} from "@ets/config";
import {MikroOrmModule} from "@mikro-orm/nestjs";
import {UserController} from "./controller/user.controller";
import {CallProviderController} from "./controller/call-provider.controller";
import {UserExtController} from "./controller/user-ext.controller";
import {UserService} from "./service/user/user.service";
import {UserExtService} from "./service/user-ext/user-ext.service";
import {CallProviderService} from "./service/call-provider/call-provider.service";
import {UserExtEntity} from "./service/user-ext/user-ext.entity";
import {UserEntity} from "./service/user/user.entity";
import {CallProviderEntity} from "./service/call-provider/call-provider.entity";
import {UserMapper} from "./service/user/user.mapper";
import {UserExtMapper} from "./service/user-ext/user-ext.mapper";

@Module({
  imports: [
    MikroOrmModule.forRoot({...microOrmConfigDev,}),
    MikroOrmModule.forFeature([UserExtEntity, UserEntity, CallProviderEntity]),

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
  providers: [AppService, UserService, UserExtService, CallProviderService, UserMapper, UserExtMapper],
})
export class AppModule {
}
