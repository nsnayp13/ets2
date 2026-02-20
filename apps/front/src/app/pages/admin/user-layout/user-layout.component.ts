import {
	ChangeDetectionStrategy,
	Component,
	inject,
	OnInit,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { AsyncPipe } from '@angular/common';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { UserFormComponent } from '../../../shared/components/user-form-new/user-form.component';
import { DxDataGridGqlComponent } from '../../../shared/components/dx-datagrid-gql/dx-data-grid-gql.component';
import { UserOutput } from '@common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

@Component({
	selector: 'ets-user-layout',
	imports: [AsyncPipe, DxDataGridGqlComponent, ButtonModule],
	templateUrl: './user-layout.component.html',
	styleUrl: './user-layout.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class UserLayoutComponent implements OnInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('openTpl', { static: true }) openTpl!: TemplateRef<Any>;
	@ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<Any>;
	@ViewChild('dataGrid') dataGrid!: DxDataGridGqlComponent;

	// Данные пользователей
	public userData$ = new BehaviorSubject<UserOutput[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	private popupDynamicLayoutService = inject(PopupDynamicLayoutService);

	// Колонки таблицы
	public columns: Any[] = [];

	/**
	 * Открывает форму для создания нового пользователя
	 */
	addUserPopup() {
		this.popupDynamicLayoutService.addPopup(
			UserFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '700px',
				height: '700px',
			},
			{},
			() => this.refreshTable(),
		);
	}

	/**
	 * Конфигурация кнопки "Создать" для таблицы
	 */
	get createButtonConfig() {
		return {
			label: 'Добавить пользователя',
			callback: () => this.addUserPopup(),
		};
	}

	/**
	 * Открывает форму для редактирования пользователя
	 */
	openUserPopup(userId: number) {
		this.popupDynamicLayoutService.addPopup(
			UserFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '700px',
				height: '700px',
			},
			{ id: userId },
			() => this.refreshTable(),
		);
	}

	ngOnInit() {
		// Определяем столбцы
		this.columns = [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				cellTpl: this.idTpl,
				sortOrder: 'desc',
			},
			{
				caption: 'Открыть',
				dataType: 'string',
				dataField: 'id',
				cellTpl: this.openTpl,
			},
			{
				caption: 'ФИО',
				dataType: 'string',
				dataField: 'fullName',
				visible: true,
			},
			{
				caption: 'Имя 1С',
				dataType: 'string',
				dataField: 'name1c',
				visible: true,
			},
			{
				caption: 'Добавочные номера',
				dataType: 'string',
				dataField: 'userExts',
				gql: 'userExts { id ext providerId provider { id name } }',
				customizeText: (cellInfo: Any) => {
					return this.formatExts(cellInfo.value);
				},
				visible: true,
			},
			{
				caption: 'Роли',
				dataType: 'string',
				dataField: 'roles',
				gql: 'roles { id name title }',
				customizeText: (cellInfo: Any) => {
					return this.formatRoles(cellInfo.value);
				},
				visible: false,
			},
			{
				caption: 'Доступ в подразделения',
				dataType: 'string',
				dataField: 'accessDepartments',
				gql: 'accessDepartments { id title }',
				customizeText: (cellInfo: Any) => {
					return this.formatAccessDepartments(cellInfo.value);
				},
				visible: true,
			},
			{
				caption: 'Email',
				dataType: 'string',
				dataField: 'email',
				visible: false,
			},
			{
				caption: 'Рабочий телефон',
				dataType: 'string',
				dataField: 'phoneWork',
				visible: true,
			},
			{
				caption: 'Связанные телефоны',
				dataType: 'string',
				dataField: 'phonesLinked',
				customizeText: (cellInfo: Any) => this.formatPhonesLinked(cellInfo.value),
				visible: true,
			},
			{
				caption: 'Отдел',
				dataType: 'string',
				dataField: 'department.title',
			},
			{
				caption: 'Отдел ID',
				dataType: 'number',
				dataField: 'departmentId',
			},
			{
				caption: 'Секция',
				dataType: 'string',
				dataField: 'section.title',
			},
			{
				caption: 'Аккаунт ID',
				dataType: 'number',
				dataField: 'accountId',
			},
			{
				caption: 'Должность',
				dataType: 'string',
				dataField: 'position',
			},
			{
				caption: 'Bitrix ID',
				dataType: 'number',
				dataField: 'bitrixId',
			},
			{
				caption: 'Показывать в списке менеджеров',
				dataType: 'boolean',
				dataField: 'showInListManager',
			},
			{
				caption: 'Показывать в мониторе',
				dataType: 'boolean',
				dataField: 'showInMonitor',
			},
			{
				caption: 'Показывать в контактах',
				dataType: 'boolean',
				dataField: 'showInContacts',
			},
			{
				caption: 'Фейковый',
				dataType: 'boolean',
				dataField: 'isFake',
			},
			{
				caption: 'Статус',
				dataType: 'boolean',
				dataField: 'active',
			},
		];
	}

	/**
	 * Форматирование связанных телефонов (массив чисел → строка)
	 */
	formatPhonesLinked(phonesLinked?: number[] | null): string {
		if (!phonesLinked || phonesLinked.length === 0) return '-';
		return phonesLinked.map(n => String(n)).join(', ');
	}

	/**
	 * Форматирование добавочных номеров с провайдером
	 * Формат: "Название провайдера номер"
	 */
	formatExts(
		userExts?: Array<{ ext: string | null; provider?: { name?: string | null } | null }>,
	): string {
		if (!userExts || userExts.length === 0) return '-';

		const formatted = userExts
			.filter(ext => ext.ext) // Фильтруем только те, у которых есть номер
			.map(ext => {
				const providerName = ext.provider?.name || 'Неизвестно';
				const extNumber = ext.ext || '';
				return `${providerName} ${extNumber}`;
			})
			.join(', ');

		return formatted || '-';
	}

	/**
	 * Форматирование ролей
	 * Формат: "Название роли" или "ID роли" если нет названия
	 */
	formatRoles(
		roles?: Array<{ id: number; name?: string | null; title?: string | null }>,
	): string {
		if (!roles || roles.length === 0) return '-';

		const formatted = roles
			.map(role => {
				// Используем title, если есть, иначе name, иначе id
				return role.title || role.name || `ID: ${role.id}`;
			})
			.join(', ');

		return formatted || '-';
	}

	/**
	 * Форматирование подразделений доступа
	 * Формат: "(количество) Название1, Название2" или "ID подразделения" если нет названия
	 */
	formatAccessDepartments(departments?: Array<{ id: number; title?: string | null }>): string {
		if (!departments || departments.length === 0) return '-';

		const count = departments.length;
		const formatted = departments
			.map(dept => {
				// Используем title, если есть, иначе id
				return dept.title || `ID: ${dept.id}`;
			})
			.join(', ');

		return `(${count}) ${formatted}`;
	}

	/**
	 * Получение CSS класса для статуса активности
	 */
	getActiveClass(active?: boolean): string {
		return active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
	}

	/**
	 * Получение текста статуса активности
	 */
	getActiveText(active?: boolean): string {
		return active ? 'Да' : 'Нет';
	}

	/**
	 * Обработчик события dgInstance от ets-dx-data-grid-gql
	 * Настраивает дополнительные опции таблицы (summary, sorting)
	 */
	dgInstance(event: Any) {
		setTimeout(() => {
			const dxInstance = event.detail.component;

			// Настраиваем дополнительные опции таблицы
			dxInstance.option({
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				sorting: {
					mode: 'multiple',
				},
			});
		}, 0);
	}

	/**
	 * Обновляет данные таблицы после сохранения формы
	 */
	private refreshTable(): void {
		if (this.dataGrid) {
			// Вызываем метод refresh компонента для перезагрузки данных через GraphQL
			this.dataGrid.refresh();
		}
	}

	/**
	 * Обработчик данных от ets-dx-data-grid-gql
	 */
	onDataChange(data: UserOutput[]): void {
		this.userData$.next(data);
	}

	/**
	 * Обработчик состояния загрузки от ets-dx-data-grid-gql
	 */
	onLoadingChange(loading: boolean): void {
		this.loading.next(loading);
	}
}
