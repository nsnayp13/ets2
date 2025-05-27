import {
  ChangeDetectionStrategy,
  Component, ContentChild,
  Input,
  TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-tabs',
	imports: [CommonModule],
	templateUrl: './tabs.component.html',
	styleUrl: './tabs.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent {
  @Input() data: any[] = [];  // Инициализация пустым массивом, чтобы избежать ошибки undefined

  @ContentChild('tab', { read: TemplateRef }) tabTemplate!: TemplateRef<any>;
  @ContentChild('tabContent', { read: TemplateRef }) tabContentTemplate!: TemplateRef<any>;

  activeTabIndex: number = 0;

  setActiveTab(index: number, event?: Event) {
    event?.preventDefault();
    this.activeTabIndex = index;
  }
}
