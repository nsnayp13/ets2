import { Injectable } from '@angular/core';
import { Store } from '../.store';
import { BehaviorSubject } from 'rxjs';
import { UseCase } from './.use-case';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';


@Injectable({ providedIn: 'root' })
export class Facade {
  readonly items$ = this.store.items$;
  readonly loading$ = this.store.loading$;

  private readonly $ = new BehaviorSubject<Partner[]>([]);

  constructor(
    private store: Store,
    private getAll: UseCase
) {}

  // Работа со стором
  load() {
    this.store.load();
  }

  create(input: any) {
    this.store.add(input);
  }

  update(id: string, input: any) {
    this.store.update({ id, input });
  }

  delete(id: string) {
    this.store.remove(id);
  }

  // Получение данных из qraphql
  load() {
    // Заменить Any
    this.getAll.execute().subscribe((: any) => {
      console.log('load facade', );

      this.$.next();
    });
  }

  get$() {
    return this.$.asObservable();
  }
}
