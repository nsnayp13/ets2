import { Injectable, computed, signal } from '@angular/core';
import { <%= className %>Store } from '../<%= fileName %>.store';
import { <%= className %>UseCase } from './<%= fileName %>.use-case';
import { <%= nameType %> } from '../../../../../../../../../apps/common/back-gql/graphql';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class <%= className %>Facade {
  constructor(
    private store: <%= className %>Store,
    private getAll<%= className %>: <%= className %>UseCase
) {}

  // Сигналы из стора
  readonly items = this.store.items;
  readonly loading = this.store.loading;

  private readonly <%= className %>$ = new BehaviorSubject<<%= nameType %>[]>([]);


  // Локальный сигнал для получения данных напрямую
  private readonly <%= className %> = signal<<%= nameType %>[]>([]);

  // Доступ к сигналу
  readonly <%= className %>Signal = computed(() => this.<%= className %>()); // только для чтения

  // Методы стора компонента
  load() {
    this.store.load();
  }

  create(input: any) {
    this.store.add(input);
  }

  update(id: string, input: any) {
    this.store.update(id, input); // было { id, input }
  }

  delete(id: string) {
    this.store.remove(id);
  }

  // Получение данных из stora
  // load<%= className %>() {
  //   this.getAll<%= className %>.execute().subscribe((data: <%= nameType %>[]) => {
  //     console.log('load<%= className %> facade', data);
  //     this.<%= className %>.set(data);
  //   });
  // }

  // Получение данных из qraphql
  load<%= className %>() {
    this.getAll<%= className %>.execute().subscribe((<%= className %>: <%= nameType %>[]) => {
      console.log('load<%= className %> facade', <%= className %>);

      this.<%= className %>$.next(<%= className %>);
    });
  }

  get<%= className %>$() {
    return this.<%= className %>$.asObservable();
  }
}
