// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Facade } from './services/.facade';
import { UseCase } from './services/.use-case';
import { Store } from './.store';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'ets-',
  imports: [CommonModule],
  providers: [Store, Facade, UseCase],
  templateUrl: './.component.html',
  styleUrls: ['./.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class Component {
  readonly facade = inject(Facade);
  readonly items$ = this.facade.items$;
  readonly $ = this.facade.get$(); //graphql

  ngOnInit() {
    this.facade.load();

    this..subscribe( => { console.log('$ component', )})
  }
}
