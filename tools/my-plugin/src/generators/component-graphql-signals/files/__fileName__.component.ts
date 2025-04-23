// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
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
export class <%= className %>Component implements OnInit {
  readonly facade = inject(<%= className %>Facade);
  readonly items$ = this.facade.items; // Элементы из стора (сигналы)
  readonly <%= className %>Signal$ = this.facade.<%= className %>Signal(); //graphql
  readonly <%= className %>$ = this.facade.get<%= className %>$(); //graphql


  ngOnInit() {
    this.facade.create('1'); // Добавляем в стор
    this.facade.load(); // Загружаем из стора
    this.facade.load<%= className %>(); // загружаем данные из потока

    // console.log("items$", this.items$);
    // console.log("<%= className %>$", this.<%= className %>$);
    console.log("<%= className %>Signal$", this.<%= className %>Signal$);

    // <%= nameType %>
    this.<%= className %>$.subscribe((value_<%= className %>: any) => { console.log('<%= className %>$ component', value_<%= className %>)})
  }
}
