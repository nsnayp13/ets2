import {
  AfterContentInit,
  ChangeDetectionStrategy,
  Component,
  ContentChildren,
  QueryList, TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-tabs',
	imports: [CommonModule],
	templateUrl: './tabs.component.html',
	styleUrl: './tabs.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent implements AfterContentInit {
  @ContentChildren('tab', { read: TemplateRef }) tabTemplates!: QueryList<TemplateRef<any>>;
  @ContentChildren('tabContent') tabContents!: QueryList<TemplateRef<any>>;

  activeTabIndex: number = 0;

  ngAfterContentInit() {
    if (!this.tabTemplates || !this.tabContents) {
      console.warn('Не переданы шаблоны вкладок или контента для вкладок.');
    }
  }

  setActiveTab(index: number, event?: Event) {
    event?.preventDefault();
    this.activeTabIndex = index;
  }
}
