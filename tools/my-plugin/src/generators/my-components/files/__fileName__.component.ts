// __fileName__.component.ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { <%= className %>Facade } from './services/<%= name %>.facade';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ets-<%= name %>',
  imports: [CommonModule],
  templateUrl: './<%= fileName %>.component.html',
  styleUrls: ['./<%= fileName %>.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class <%= className %>Component {
  data$ = this.facade.<%= name %>DataEntities$;

  constructor(private facade: <%= className %>Facade) {}

  ngOnInit() {
    this.facade.get<%= className %>Data();
    console.log('из компонента getAll', this.facade.get<%= className %>Data());

    console.log('nameEndpoint: <%= nameEndpoint %>');
  }
}
