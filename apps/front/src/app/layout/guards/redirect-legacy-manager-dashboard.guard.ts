import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/**
 * Редирект `/layout/manager/dashboard/:userId` → `/layout/admin/manager/dashboard/:userId`
 * (страница живёт в админке и рендерится на клиенте по `server.routes` `layout/admin/**`).
 */
export const redirectLegacyManagerDashboardToAdminGuard: CanActivateFn = route => {
	const userId = route.paramMap.get('userId');
	const router = inject(Router);
	if (!userId?.trim()) {
		return router.createUrlTree(['/layout', 'admin']);
	}
	return router.createUrlTree(['/layout', 'admin', 'manager', 'dashboard', userId]);
};
