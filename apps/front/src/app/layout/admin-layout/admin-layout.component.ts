import {
	AfterViewInit,
	CUSTOM_ELEMENTS_SCHEMA,
	Component,
	OnInit,
	ViewChild,
	ViewContainerRef,
	inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { AdminUserStore } from './stores/user.store';
import { AdminDepartmentStore } from './stores/department.store';
import { PopupDynamicLayoutComponent } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.component';
import { AdminNavComponent } from './admin-nav/admin-nav.component';

/**
 * AdminLayout — layout для админки (layout/admin/...).
 * Содержит горизонтальное меню навигации, router-outlet и якорь (vcr) для попапов.
 */
@Component({
	selector: 'ets-admin-layout',
	standalone: true,
	imports: [RouterOutlet, AdminNavComponent],
	providers: [PopupDynamicLayoutService, PopupDynamicLayoutComponent],
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	template: `
		<div class="admin-layout">
			<ets-admin-nav />
			<div class="admin-layout__content">
				<router-outlet />
			</div>
			<ng-container #popupAnchor></ng-container>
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
				overflow: auto;
			}
		`,
	],
})
export class AdminLayoutComponent implements OnInit, AfterViewInit {
	@ViewChild('popupAnchor', { read: ViewContainerRef }) popupVcr!: ViewContainerRef;

	private userStore = inject(AdminUserStore);
	private departmentStore = inject(AdminDepartmentStore);
	private popupService = inject(PopupDynamicLayoutService);

	ngOnInit(): void {
		this.userStore.load();
		this.departmentStore.load();
	}

	ngAfterViewInit(): void {
		if (this.popupVcr) {
			this.popupService.setPopupVcr(this.popupVcr);
		}
	}
}
