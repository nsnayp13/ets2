import {
	Component,
	EventEmitter,
	Output,
	ChangeDetectionStrategy,
	ViewChild,
	TemplateRef,
	Injector,
	ViewContainerRef,
} from '@angular/core';
import { DxDataGridComponent } from '@ui/components/dx-datagrid';
import { DatePicker } from 'primeng/datepicker';
import { Popover } from 'primeng/popover';
import { Button } from 'primeng/button';
import { Tooltip } from 'primeng/tooltip';
import { FormsModule } from '@angular/forms';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
@Component({
	selector: 'ets-dx-data-grid-extended',
	templateUrl: './dx-data-grid-extended.component.html',
	styleUrls: ['./dx-data-grid-extended.component.scss'],
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [DxDataGridComponent, DatePicker, Popover, Button, Tooltip, FormsModule],
})
/** Это чистая обертка расширенная, с календарем, сохраненными настройкми. Таблица из админки в общем. Если нужна просто таблица то это ui-dx-data-grid*/
export class DxDataGridExtendedComponent {
	dxId: string = this.generateUniqueId();

	constructor(private injector: Injector) {}

	@Output() dgInstance = new EventEmitter<CustomEvent>();
	// Свойства для DatePicker
	selectedDate: Date | null = null;
	dateRange: Date[] | null = null;

	@ViewChild('customTemplate', { static: false }) customTemplate!: TemplateRef<Any>;
	@ViewChild('popover', { static: false }) popover!: Popover;

	// Настройки календаря
	calendarConfig = {
		numberOfMonths: 2,
		showIcon: true,
		showButtonBar: true,
		showTime: false,
		showSeconds: false,
		hourFormat: '24' as const,
		dateFormat: 'dd.mm.yy',
		placeholder: 'Выберите дату',
		locale: 'ru',
	};

	onDgInstance(event: Any): void {
		const customEvent = event as CustomEvent;
		this.dgInstance.emit(customEvent);

		setTimeout(() => {
			const componentElement = document.getElementById(this.dxId);
			const toolbarAfter = componentElement?.querySelector('.dx-toolbar-after');
			if (toolbarAfter) {
				// Очищаем предыдущие кастомные элементы
				const existingContainers = toolbarAfter.querySelectorAll(
					'.custom-toolbar-template',
				);
				existingContainers.forEach(container => {
					const viewRef = (container as Any)._viewRef;
					if (viewRef) {
						viewRef.destroy();
					}
					container.remove();
				});

				// Создаем контейнер для шаблона
				const container = document.createElement('div');
				container.className = 'custom-toolbar-template';
				container.style.cssText = `
        display: inline-block;
        vertical-align: middle;
        margin-left: 10px;
      `;

				// Добавляем контейнер в toolbar
				toolbarAfter.appendChild(container);

				// Создаем ViewContainerRef для контейнера
				const viewContainerRef = this.createViewContainerForElement(container);

				// Создаем view из шаблона
				const viewRef = viewContainerRef.createEmbeddedView(this.customTemplate);

				// Запускаем change detection
				viewRef.detectChanges();

				// Перемещаем созданные элементы внутрь контейнера
				const rootNodes = viewRef.rootNodes;
				rootNodes.forEach(node => {
					if (node.nodeType === Node.ELEMENT_NODE) {
						container.appendChild(node);
					}
				});

				// Сохраняем ссылку
				(container as Any)._viewRef = viewRef;
			}
		}, 100);

		// Передаем в option()
		//const customElement = this.createCustomToolbarElement();

		// Передаем в option()
		// event.detail.component.option('toolbar', {
		// 	items: [
		// 		{
		// 			location: 'after',
		// 			template: this.customTemplate,
		// 		},
		// 	],
		// });
	}

	private createViewContainerForElement(element: HTMLElement): ViewContainerRef {
		const viewContainerRef = this.injector.get(ViewContainerRef);
		(viewContainerRef as Any)._element = element;
		return viewContainerRef;
	}

	clickBtn(event: Event) {
		this.popover.toggle(event);
	}

	private generateUniqueId(): string {
		return 'dx-grid-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
	}
}
