import {Injectable} from '@nestjs/common';

@Injectable()
export class TestService {
  testmethod(): { message: string } {
    return {message: 'testmethod'};
  }
}
