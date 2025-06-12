import { Injectable } from '@angular/core';

@Injectable({
	providedIn: 'root',
})
export class SimpleEncryptionService {
	private shift = 3;

	encrypt(text: string): string {
		return [...text].map(char => String.fromCharCode(char.charCodeAt(0) + this.shift)).join('');
	}

	decrypt(cipher: string): string {
		return [...cipher]
			.map(char => String.fromCharCode(char.charCodeAt(0) - this.shift))
			.join('');
	}
}
