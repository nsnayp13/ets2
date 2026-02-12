import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { LayoutAccountContext } from '../services/layout-account-context.service';

/**
 * HTTP-интерцептор: добавляет заголовок Account-Id ко всем запросам.
 *
 * Берёт accountId из LayoutAccountContext (root-level bridge).
 * AccountStore (SiteLayout) пишет в LayoutAccountContext при смене аккаунта.
 *
 * Регистрируется в app config через provideHttpClient(withInterceptors([accountIdInterceptor])).
 */
export const accountIdInterceptor: HttpInterceptorFn = (req, next) => {
  const accountContext = inject(LayoutAccountContext);
  const accountId = accountContext.accountId();

  if (accountId) {
    const cloned = req.clone({
      setHeaders: {
        'Account-Id': String(accountId),
      },
    });
    return next(cloned);
  }

  return next(req);
};
