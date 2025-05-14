import { Injectable } from '@angular/core';
import { <%= className %>Service } from './<%= fileName %>.service';

@Injectable()
export class <%= className %>UseCase {
  constructor(private service: <%= className %>Service) {}

  load() {
    return this.service.getAll();
  }

  execute() {
    return this.service.get<%= className %>();
  }

  create(input: any) {
    return this.service.create(input);
  }

  update(id: string, input: any) {
    return this.service.update(id, input);
  }

  delete(id: string) {
    return this.service.delete(id);
  }
}
