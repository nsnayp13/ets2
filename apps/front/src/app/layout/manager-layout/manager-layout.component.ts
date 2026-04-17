import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Оболочка менеджерской зоны (сейчас дашборд перенесён в `/layout/admin/manager/dashboard/:userId`;
 * компонент оставлен на случай будущих экранов под `/layout/manager/*`).
 * без бокового/верхнего меню AdminLayout и без провайдеров админ-сторов.
 */
@Component({
	selector: 'ets-manager-layout',
	standalone: true,
	imports: [RouterOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			class="flex h-screen min-h-screen min-w-0 flex-col bg-slate-50"
		>
			<div
				class="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto"
			>
				<div
					class="ets-manager-outlet-shell flex min-h-0 min-w-0 flex-1 flex-col"
				>
					<router-outlet />
				</div>
			</div>
		</div>
	`,
	styles: [
		`
			/* Рендер активного роута — сосед после <router-outlet>; flex-цепочка как у AdminLayout. */
			.ets-manager-outlet-shell > router-outlet + * {
				flex: 1 1 auto;
				min-height: 0;
				min-width: 0;
				display: flex;
				flex-direction: column;
			}
		`,
	],
})
export class ManagerLayoutComponent {}
