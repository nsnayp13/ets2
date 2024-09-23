import {Injectable} from '@nestjs/common';

@Injectable()
export class Service {
  getData(): { message: string } {
    return {message: 'Hello API'};
  }
}
