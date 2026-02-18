import { inject, Injectable, OnDestroy } from '@angular/core';
import { filter } from 'rxjs';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AccountPersistenceService } from './account-persistence.service';
import { AccountStore } from '../stores/account.store';

/**
 * При переходах по ссылкам внутри site-layout восстанавливает в URL якорь текущего аккаунта.
 * Источник правды — AccountStore.accountKey(); если в URL после перехода нет hash — подставляем его из store.
 * Сервис предоставляется только в SiteLayoutComponent.
 */
@Injectable()
export class AccountHashRoutingService implements OnDestroy {
  private readonly router = inject(Router);
  private readonly accountStore = inject(AccountStore);
  private readonly accountPersistence = inject(AccountPersistenceService);
  private sub: Subscription | null = null;

  constructor() {
    this.sub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => {
        if (typeof window === 'undefined') return;

        const hasHash = this.accountPersistence.getAccountKeyFromHash() != null;
        if (hasHash) return;

        const activeKey = this.accountStore.accountKey();
        if (activeKey) {
          this.accountPersistence.setHash(activeKey);
        }
      });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
