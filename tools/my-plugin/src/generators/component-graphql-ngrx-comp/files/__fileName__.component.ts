// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { <%= className %>Facade } from './services/<%= fileName %>.facade';
import { <%= className %>UseCase } from './services/<%= fileName %>.use-case';
import { <%= className %>Store } from './<%= fileName %>.store';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'ets-<%= name %>',
  imports: [CommonModule],
  providers: [<%= className %>Store, <%= className %>Facade, <%= className %>UseCase],
  templateUrl: './<%= fileName %>.component.html',
  styleUrls: ['./<%= fileName %>.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class <%= className %>Component {
  readonly facade = inject(<%= className %>Facade);
  readonly items$ = this.facade.items$;
  readonly <%= className %>$ = this.facade.get<%= className %>$(); //graphql

  ngOnInit() {
    this.facade.load(); // загружаем данные из стора
    this.facade.load<%= className %>(); // загружаем данные из потока

    /*this.<%= className %>$.subscribe((<%= className %>: <%= nameType %>[]) => { console.log('<%= className %>$ component', <%= className %>)})*/
  }
}
