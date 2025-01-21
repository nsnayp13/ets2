import {Controller, Get, Query} from '@nestjs/common';
import {ApiTags} from '@nestjs/swagger';
import {InjectQueue} from "@nestjs/bullmq";
import {Queue} from "bullmq";

@ApiTags('call')
@Controller('call')
export class CallController {
  constructor(
    @InjectQueue('CALL') private callQ: Queue
  ) {
  }

  @Get('mango')
  async mango(@Query() query: any) {
    return this.callQ.add('mango-event', query)
    return true
  }
}
