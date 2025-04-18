import { Injectable } from '@angular/core';
import { <%= className %>Service } from '../services/<%= fileName %>.service';

@Injectable({ providedIn: 'root' })
export class Load<%= className %>UseCase {
  constructor(private service: <%= className %>Service) {}

  execute() {
    return this.service.getData();
  }
}
