import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { I<%= fileName.charAt(0).toUpperCase() + fileName.slice(1) %>Entity } from '../<%= fileName %>.model';

@Injectable({ providedIn: 'root' })
export class <%= className %>Service {
  getData() {
    const data: I<%= fileName.charAt(0).toUpperCase() + fileName.slice(1) %>Entity[] = [
      { id: '1', title: 'One' },
      { id: '2', title: 'Two' }
    ];
    return of(data).pipe(delay(500)); // эмуляция запроса
  }
}
