import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class OemUrlService {
	private readonly router = inject(Router);

	/**
	 * Извлекает OEM код из текущего URL
	 */
	extractOemCodeFromUrl(): string | null {
		const url = this.router.url;
		const match = url.match(/\/offers\/[^/]+\/([^/#?]+)/);
		if (match && match[1]) {
			return match[1];
		}
		return null;
	}
}
