import {Module} from '@nestjs/common';
import {TelegramService} from './telegram.service';
import {TelegrafModule} from "nestjs-telegraf";
import {TelegramUpdate} from "./telegram.update";
import {TelegramController} from "./telegram.controller";
import {Service} from "@ets/service";
import {BullModule} from "@nestjs/bullmq";
import {RedisConfig, TelegramToken} from "@ets/config";
import {Telegraf} from "telegraf";
import {TelegramProcessor} from "./telegram.processor";
import {UserService} from "../../../back/src/app/service/user/user.service";
import {AppModule} from "../../../back/src/app/app.module";
import {MikroOrmModule} from "@mikro-orm/nestjs";
import {microOrmConfigDev} from "@ets/db-config";

@Module({
  imports: [

    BullModule.forRoot({
      connection: {
        ...RedisConfig,
      },
    }),

    BullModule.registerQueue({
      name: "TELEGRAM",
    }),

    MikroOrmModule.forRoot({...microOrmConfigDev}),

    TelegrafModule.forRoot({
      token: TelegramToken,
      // include: [TelegramModule],
    }),
    AppModule
  ],
  providers: [

    {
      provide: Telegraf,
      useFactory: () => {
        return new Telegraf(TelegramToken);
      },
    },


    TelegramService, TelegramUpdate, Service, TelegramProcessor],
  controllers: [TelegramController],
  exports: []
})
export class TelegramModule {
}
