import {Controller, Get} from '@nestjs/common';

import {Service} from "@ets/service";
import {AppService} from "./app.service";
import {ApiResponse, ApiTags} from "@nestjs/swagger";
import {ProductDto} from "@ets/types";
import {Product} from "@ets/service";
import {EntityManager} from "@mikro-orm/postgresql";
import {InjectEntityManager} from "@mikro-orm/nestjs";


@ApiTags('app')
@Controller('app')
export class AppController {
  constructor(private readonly service: Service,
              private appService: AppService,
              //@InjectEntityManager('db11') private readonly em11: EntityManager,
              private em: EntityManager
  ) {
  }

  // @Get()
  // getData() {
  //   return this.service.getData();
  // }
  //
  // @Get('test')
  // test() {
  //   return this.em.getRepository(Product).find({}, {limit: 1});
  // }
  //
  //
  // @Get('send')
  // send() {
  //   return this.appService.sendMessageToTg();
  // }
  //
  //
  // @ApiResponse({
  //   status: 200,
  //   description: 'The found record',
  //   type: ProductDto,
  // })
  // @Get('product')
  // awdwad(): ProductDto {
  //   return {name: 'test'};
  // }
}
