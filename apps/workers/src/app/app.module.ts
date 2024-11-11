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
import {BitrixService, CustomerService, OdataService, ProductService, YadirectService} from "@ets/service";
import {BitrixProcessor} from "./bitrix.processor";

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
    BullModule.registerQueue({
      name: BULL_QUEUES.BITRIX,
    }),
    HttpModule,
    ScheduleModule.forRoot()
  ],
  controllers: [AppController],
  providers: [AppService, OrderProcessor, YaDirectProcessor, BitrixProcessor, CronService, ProductService, YadirectService, HttpModule, OdataService, CustomerService, BitrixService],
})
export class AppModule {
}
