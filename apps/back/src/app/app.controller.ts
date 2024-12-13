import {Controller} from '@nestjs/common';
import {Automapper} from "./automapper";


@Controller('app')
export class AppController {
  constructor() {
    const a = new Automapper()
  }
}
