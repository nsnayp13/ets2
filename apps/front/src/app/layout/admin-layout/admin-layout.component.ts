import {
	CUSTOM_ELEMENTS_SCHEMA,
	Component,
	DestroyRef,
	OnInit,
	inject,
	signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
	ActivatedRouteSnapshot,
	NavigationEnd,
	Router,
	RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { AdminUserStore } from './stores/user.store';
import { AdminDepartmentStore } from './stores/department.store';
import { PopupDynamicLayoutComponent } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.component';
import { AdminNavComponent } from './admin-nav/admin-nav.component';

function getLeafRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
	let r = route;
	while (r.firstChild) r = r.firstChild;
	return r;
}

/**
 * AdminLayout — layout для админки (layout/admin/...).
 * Содержит горизонтальное меню навигации, router-outlet и якорь (vcr) для попапов.
 * Нав скрывается, если у активного роута data.hideAdminNav === true (например, страница акций).
 */
@Component({
	selector: 'ets-admin-layout',
	standalone: true,
	imports: [RouterOutlet, AdminNavComponent, PopupDynamicLayoutComponent],
	providers: [PopupDynamicLayoutService],
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	template: `
		<div class="admin-layout">
			@if (showAdminNav()) {
				<ets-admin-nav />
			}
			<div class="admin-layout__content">
				<div class="admin-layout__outlet-shell">
					<router-outlet />
				</div>
			</div>
			<ng-container></ng-container>
			<lib-popup-dynamic-layout></lib-popup-dynamic-layout>
		</div>
	`,
	styles: [
		`
			.admin-layout {
				display: flex;
				flex-direction: column;
				min-height: 100vh;
				height: 100vh;
			}
			.admin-layout__content {
				flex: 1;
				min-height: 0;
				display: flex;
				flex-direction: column;
				overflow: auto;
			}
			.admin-layout__outlet-shell {
				flex: 1 1 auto;
				min-height: 0;
				display: flex;
				flex-direction: column;
			}
			.admin-layout__outlet-shell > router-outlet + * {
				flex: 1 1 auto;
				min-height: 0;
				display: flex;
				flex-direction: column;
			}
		`,
	],
})
export class AdminLayoutComponent implements OnInit {
	private readonly router = inject(Router);
	private readonly destroyRef = inject(DestroyRef);
	private readonly userStore = inject(AdminUserStore);
	private readonly departmentStore = inject(AdminDepartmentStore);
	private readonly popupService = inject(PopupDynamicLayoutService);

	/** Показывать ли горизонтальное меню (скрыто для роутов с data.hideAdminNav) */
	readonly showAdminNav = signal(true);

	ngOnInit(): void {
		this.userStore.load();
		this.departmentStore.load();
		this.updateShowAdminNav();
		this.router.events
			.pipe(
				filter((e): e is NavigationEnd => e instanceof NavigationEnd),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(() => this.updateShowAdminNav());
	}

	private updateShowAdminNav(): void {
		const leaf = getLeafRoute(this.router.routerState.snapshot.root);
		const hide = leaf.data['hideAdminNav'] === true;
		this.showAdminNav.set(!hide);
	}
}
