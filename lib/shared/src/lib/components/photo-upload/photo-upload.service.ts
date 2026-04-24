import { Injectable, inject, InjectionToken, Optional } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { FileEntity } from './interfaces';

// InjectionToken для API URL
export const PHOTO_UPLOAD_API_URL = new InjectionToken<string>('PHOTO_UPLOAD_API_URL', {
	providedIn: 'root',
	factory: () => '/api/files', // Значение по умолчанию
});

@Injectable({
	providedIn: 'root',
})
export class PhotoUploadService {
	private readonly http = inject(HttpClient);
	private readonly apiUrl = inject(PHOTO_UPLOAD_API_URL, { optional: true }) || '/api/files';

	async uploadFile(file: File, folder?: string): Promise<FileEntity | null> {
		try {
			// Конвертируем файл в base64
			const base64 = await this.fileToBase64(file);

			const mimeType =
				typeof file.type === 'string' && file.type.trim().length > 0
					? file.type
					: 'application/octet-stream';

			const payload: { filename: string; mimeType: string; base64: string; folder?: string } = {
				filename: file.name,
				mimeType,
				base64: base64,
			};

			if (folder) {
				payload.folder = folder;
			}

			const url = `${this.apiUrl}/upload`;
			console.log('Uploading file to:', url);

			const response = await firstValueFrom(
				this.http.post<FileEntity>(url, payload, {
					headers: {
						'Content-Type': 'application/json',
					},
				}),
			);

			return response;
		} catch (error: any) {
			console.error('Ошибка загрузки файла:', error);
			console.error('URL:', `${this.apiUrl}/upload`);
			if (error?.error) {
				console.error('Error response:', error.error);
			}
			if (error?.message) {
				console.error('Error message:', error.message);
			}
			return null;
		}
	}

	async getFileById(id: number): Promise<FileEntity | null> {
		try {
			const response = await firstValueFrom(
				this.http.get<FileEntity>(`${this.apiUrl}/${id}`),
			);
			// Добавляем previewUrl для отображения
			if (response && !response.previewUrl) {
				// Можно загрузить файл и конвертировать в base64, или использовать filepath
				// Пока просто возвращаем без previewUrl, компонент покажет placeholder
			}
			return response;
		} catch (error) {
			console.error('Ошибка получения файла:', error);
			return null;
		}
	}

	async updateFile(fileId: number, base64: string): Promise<FileEntity | null> {
		try {
			const payload = { base64 };
			const response = await firstValueFrom(
				this.http.put<FileEntity>(`${this.apiUrl}/${fileId}`, payload),
			);
			return response;
		} catch (error) {
			console.error('Ошибка обновления файла:', error);
			return null;
		}
	}

	private fileToBase64(file: File): Promise<string> {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				const base64 = (reader.result as string).split(',')[1]; // Убираем префикс data:image/...
				resolve(base64);
			};
			reader.onerror = reject;
			reader.readAsDataURL(file);
		});
	}
}
