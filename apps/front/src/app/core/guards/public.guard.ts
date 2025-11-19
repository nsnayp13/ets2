import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { CanActivate } from '@angular/router';
import { Observable, of } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class PublicGuard implements CanActivate {
	private platformId = inject(PLATFORM_ID);

	canActivate(): Observable<boolean> {
		// Всегда разрешаем доступ для публичных страниц
		return of(true);
	}
}
