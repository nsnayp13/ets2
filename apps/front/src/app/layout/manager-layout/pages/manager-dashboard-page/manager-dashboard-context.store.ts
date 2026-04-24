import { Injectable, signal } from '@angular/core';

import type { PortfolioFocus } from './manager-dashboard.models';

@Injectable()
export class ManagerDashboardContextStore {
	readonly userId = signal<number | null>(null);
	readonly canShowAbsoluteSums = signal(false);
	readonly refreshToken = signal(0);
	readonly portfolioFocus = signal<PortfolioFocus>('urgent');

	setUserId(userId: number | null): void {
		this.userId.set(userId);
	}

	setCanShowAbsoluteSums(canShowAbsoluteSums: boolean): void {
		this.canShowAbsoluteSums.set(canShowAbsoluteSums);
	}

	setPortfolioFocus(focus: PortfolioFocus): void {
		this.portfolioFocus.set(focus);
	}

	refresh(): void {
		this.refreshToken.update(value => value + 1);
	}
}
