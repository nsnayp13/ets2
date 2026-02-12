import { Injectable, signal } from '@angular/core';

/**
 * Root-level bridge для передачи accountId из AccountStore (scoped к SiteLayout)
 * в HTTP-интерцептор (root-level).
 *
 * AccountStore вызывает setAccountId() при смене аккаунта.
 * Интерцептор читает accountId() для заголовка Account-Id.
 */
@Injectable({ providedIn: 'root' })
export class LayoutAccountContext {
  private readonly _accountId = signal<number | null>(null);

  /** Текущий accountId для HTTP-заголовка. */
  readonly accountId = this._accountId.asReadonly();

  /** Вызывается из AccountStore при смене аккаунта. */
  setAccountId(id: number | null): void {
    this._accountId.set(id);
  }
}
