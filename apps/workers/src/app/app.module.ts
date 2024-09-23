import {Module} from '@nestjs/common';
import {AppController} from './app.controller';
import {AppService} from './app.service';
import {BullModule} from "@nestjs/bullmq";
import {BULL_QUEUES, RedisConfig} from "@ets/config";
import {OrderProcessor} from "./order.processor";
import {HttpModule} from "@nestjs/axios";
import {YaDirectProcessor} from "./ya-direct.processor";
import {CronService} from "./cron.service";
import {ScheduleModule} from "@nestjs/schedule";
import {MikroOrmModule} from "@mikro-orm/nestjs";
import {microOrmConfigProd} from "@ets/db-config";
import {ProductService, YadirectService} from "@ets/service";

@Module({
  imports: [
    MikroOrmModule.forRoot(microOrmConfigProd),
    BullModule.forRoot({
      connection: {
        ...RedisConfig,
      },
    }),

    BullModule.registerQueue({
      name: "ORDERS",
    }),

    BullModule.registerQueue({
      name: BULL_QUEUES.YADIRECT,
    }),
    HttpModule,
    ScheduleModule.forRoot()
  ],
  controllers: [AppController],
  providers: [AppService, OrderProcessor, YaDirectProcessor, CronService, ProductService, YadirectService, HttpModule],
})
export class AppModule {
}
