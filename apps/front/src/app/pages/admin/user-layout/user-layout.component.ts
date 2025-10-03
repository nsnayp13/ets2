import { ChangeDetectionStrategy, Component, Inject, OnInit, ViewChild } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Table } from 'primeng/table';

import { AsyncPipe, NgIf } from '@angular/common';
import { gql } from 'apollo-angular';
import { ApolloClient } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { UserFormComponent } from '../../../shared/components/user-form-new/user-form.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';

// GraphQL запрос через UserResolver
const GET_USERS = gql`
	query GetUsers {
		users {
			id
			name
			secondName
			lastName
			active
			email
			phoneWork
			departmentId
			partnerId
			showInListManager
			showInMonitor
			partner {
				id
				title
			}
		}
	}
`;

// GraphQL запрос для получения user_exts через Hasura (отдельно)
const GET_USER_EXTS = gql`
	query GetUserExts {
		mngr_user_ext {
			id
			ext
			provider_id
			user_id
		}
	}
`;

// Интерфейс для данных пользователя из UserResolver
interface User {
	id: number;
	name?: string;
	secondName?: string;
	lastName?: string;
	active?: boolean;
	email?: string;
	phoneWork?: string;
	departmentId?: number;
	partnerId?: number;
	showInListManager?: boolean;
	showInMonitor?: boolean;
	partner?: {
		id: number;
		title: string;
	};
}

// Интерфейс для user_exts
interface UserExt {
	id: number;
	ext: string;
	provider_id: number;
	user_id: number;
}

// Расширенный интерфейс для таблицы
interface UserWithExts extends User {
	user_exts: UserExt[];
}

@Component({
	selector: 'ets-user-layout',
	imports: [
		AsyncPipe,
		NgIf,
		TableModule,
		ButtonModule,
		InputTextModule,
		TooltipModule,
		RippleModule,
	],
	templateUrl: './user-layout.component.html',
	styleUrl: './user-layout.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class UserLayoutComponent implements OnInit {
	@ViewChild('dt') table!: Table;

	private hasuraClient: ApolloClient;

	// Данные пользователей из UserResolver + Hasura (user_exts)
	public hasuraData$ = new BehaviorSubject<UserWithExts[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// Для поиска
	public globalFilterValue = '';

	constructor(
		@Inject('HASURA_APOLLO_CLIENT') hasuraClient: ApolloClient,
		private apollo: Apollo,
		private popupDynamicLayoutService: PopupDynamicLayoutService,
	) {
		this.hasuraClient = hasuraClient;
	}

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
		this.loadHasuraData();
	}

	/**
	 * Загрузка данных пользователей из UserResolver и user_exts из Hasura
	 */
	private async loadHasuraData(): Promise<void> {
		this.loading.next(true);

		try {
			// Загружаем пользователей через UserResolver (используем обычный Apollo для backend)
			const usersResult = await this.apollo.client.query<{ users: User[] }>({
				query: GET_USERS,
				fetchPolicy: 'network-only',
			});

			// Загружаем user_exts через Hasura (используем hasuraClient)
			const extsResult = await this.hasuraClient.query<{ mngr_user_ext: UserExt[] }>({
				query: GET_USER_EXTS,
				fetchPolicy: 'network-only',
			});

			const users = usersResult.data?.users || [];
			const exts = extsResult.data?.mngr_user_ext || [];

			// Объединяем данные: добавляем user_exts к каждому пользователю
			const usersWithExts: UserWithExts[] = users.map(user => ({
				...user,
				user_exts: exts.filter(ext => ext.user_id === user.id),
			}));

			this.hasuraData$.next(usersWithExts);
			this.loading.next(false);
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (_error) {
			this.loading.next(false);
		}
	}

	/**
	 * Глобальный поиск по таблице
	 */
	onGlobalFilter(event: Event): void {
		const target = event.target as HTMLInputElement;
		this.globalFilterValue = target.value;
		this.table.filterGlobal(this.globalFilterValue, 'contains');
	}

	/**
	 * Форматирование добавочных номеров через запятую
	 */
	formatExts(userExts: Array<{ ext: string }>): string {
		if (!userExts || userExts.length === 0) return '-';
		return userExts.map(ext => ext.ext).join(', ');
	}

	/**
	 * Получение CSS класса для статуса активности
	 */
	getActiveClass(active: boolean): string {
		return active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
	}

	/**
	 * Получение текста статуса активности
	 */
	getActiveText(active: boolean): string {
		return active ? 'Активен' : 'Неактивен';
	}

	/**
	 * Полное имя пользователя
	 */
	getFullName(user: UserWithExts): string {
		const parts = [user.lastName, user.name, user.secondName].filter(Boolean);
		return parts.join(' ') || '-';
	}

	/**
	 * Получение диапазона ID для footer
	 */
	getTotalIds(data: UserWithExts[]): string {
		if (!data || data.length === 0) return '0';

		const ids = data.map(item => item.id).sort((a, b) => a - b);
		const minId = Math.min(...ids);
		const maxId = Math.max(...ids);

		if (minId === maxId) {
			return minId.toString();
		}

		return `${minId}-${maxId}`;
	}

	/**
	 * Получение текущего времени для footer
	 */
	getCurrentTime(): string {
		return new Date().toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
		});
	}
}
