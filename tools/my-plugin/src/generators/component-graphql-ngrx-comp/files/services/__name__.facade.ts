import { Injectable } from '@angular/core';
import { <%= className %>Store } from '../<%= fileName %>.store';
import { BehaviorSubject } from 'rxjs';
import { <%= className %>UseCase } from './<%= fileName %>.use-case';
import { <%= nameType %> } from '../../../../../../../../apps/common/back-gql/graphql';


@Injectable({ providedIn: 'root' })
export class <%= className %>Facade {
  readonly items$ = this.store.items$;
  readonly loading$ = this.store.loading$;

  private readonly <%= className %>$ = new BehaviorSubject<<%= nameType %>[]>([]);

  constructor(
    private store: <%= className %>Store,
    private getAll<%= className %>: <%= className %>UseCase
  ) {}

  // Работа со стором компонета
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
