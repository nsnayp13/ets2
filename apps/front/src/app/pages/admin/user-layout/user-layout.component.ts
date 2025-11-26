import {
	ChangeDetectionStrategy,
	Component,
	OnInit,
	TemplateRef,
	ViewChild,
	inject,
	ApplicationRef,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { AsyncPipe, NgIf } from '@angular/common';
import { gql } from 'apollo-angular';
import { Apollo } from 'apollo-angular';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { UserFormComponent } from '../../../shared/components/user-form-new/user-form.component';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { UserOutput } from '@common/back-gql/graphql';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// GraphQL запрос через UserResolver
const GET_USERS = gql`
	query GetUsers {
		users {
			id
			name
			name1c
			secondName
			lastName
			fullName
			active
			email
			phoneWork
			departmentId
			sectionId
			accountId
			showInListManager
			showInMonitor
			showInContacts
			isFake
			position
			bitrixId
			shortName
			department {
				id
				title
			}
			section {
				id
				title
			}
			userExts {
				id
				ext
				providerId
				provider {
					id
					name
				}
			}
			roles {
				id
				name
				title
			}
		}
	}
`;

@Component({
	selector: 'ets-user-layout',
	imports: [AsyncPipe, NgIf, DxDataGridExtendedComponent],
	templateUrl: './user-layout.component.html',
	styleUrl: './user-layout.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class UserLayoutComponent implements OnInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('openTpl', { static: true }) openTpl!: TemplateRef<Any>;
	@ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<Any>;

	// Данные пользователей из UserResolver
	public userData$ = new BehaviorSubject<UserOutput[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	private apollo = inject(Apollo);
	private popupDynamicLayoutService = inject(PopupDynamicLayoutService);
	private app = inject(ApplicationRef);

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
		);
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
		);
	}

	ngOnInit() {
		this.loadUserData();
	}

	/**
	 * Загрузка данных пользователей из UserResolver через Apollo
	 */
	private loadUserData(): Promise<void> {
		this.loading.next(true);

		return this.apollo
			.query<{ users: UserOutput[] }>({
				query: GET_USERS,
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				const data = result?.data?.users || [];
				this.userData$.next(data);
				this.loading.next(false);
			})
			.catch(_error => {
				this.loading.next(false);
			});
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
	 * Настройка DevExtreme таблицы
	 */
	dgInstance(event: Any) {
		setTimeout(() => {
			event.detail.component.option({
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
				columns: [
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
					},
					{
						caption: 'Имя 1С',
						dataType: 'string',
						dataField: 'name1c',
					},
					{
						caption: 'Добавочные номера',
						dataType: 'string',
						dataField: 'userExts',
						customizeText: (cellInfo: Any) => {
							return this.formatExts(cellInfo.value);
						},
					},
					{
						caption: 'Роли',
						dataType: 'string',
						dataField: 'roles',
						customizeText: (cellInfo: Any) => {
							return this.formatRoles(cellInfo.value);
						},
					},
					{
						caption: 'Email',
						dataType: 'string',
						dataField: 'email',
					},
					{
						caption: 'Рабочий телефон',
						dataType: 'string',
						dataField: 'phoneWork',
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
				],
				dataSource: this.userData$.value,
				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						const container = cell.cellElement;
						container.innerHTML = '';

						// Создаём embedded view из нужного template
						const viewRef = cell.column?.cellTpl.createEmbeddedView({
							$implicit: cell.data,
						});

						// Присоединяем к change detection
						this.app.attachView(viewRef);

						// Вставляем DOM элементы в контейнер
						viewRef.rootNodes.forEach((node: Any) => {
							container.appendChild(node);
						});
					}
				},
			});

			this.userData$.subscribe(data => {
				event.detail.component.option('dataSource', data);
			});
		}, 0);
	}
}
