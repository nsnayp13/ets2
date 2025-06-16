import {
	HttpErrorResponse,
	HttpEvent,
	HttpHandlerFn,
	HttpInterceptorFn,
	HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';
import { NotificationToastService } from '../../../../../../lib/service/src/lib/services/notification-toast.service';
import { Notifications } from '../constants/notifications.constants';

export const errorInterceptor: HttpInterceptorFn = (
	req: HttpRequest<any>,
	next: HttpHandlerFn,
): Observable<HttpEvent<any>> => {
	const notificationToastService = inject(NotificationToastService);

	return next(req).pipe(
		catchError((err: unknown) => {
			if (err instanceof HttpErrorResponse) {
				if (err.status === 500) {
					notificationToastService.addToast(
						Notifications.SERVER_ERROR_NOTIFICATION_TEXT || 'Ошибка сервера',
						'error',
					);
				}

				if (err.status === 0) {
					notificationToastService.addToast(
						Notifications.SERVER_ERROR_NOTIFICATION_TEXT || 'Ошибка сервера',
						'error',
					);
				}
			}

			const error =
				err instanceof HttpErrorResponse
					? err.error?.message || err.statusText
					: 'Unknown error';

			return throwError(() => error);
		}),
	);
};
