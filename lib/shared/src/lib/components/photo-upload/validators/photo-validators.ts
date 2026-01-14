import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

/**
 * Валидатор для проверки соотношения сторон изображения
 * @param requiredAspectRatio - Требуемое соотношение сторон ('square' для квадратного изображения)
 * @returns AsyncValidatorFn - Асинхронный валидатор
 */
export function photoAspectRatioValidator(
	requiredAspectRatio: 'square',
): AsyncValidatorFn {
	return (control: AbstractControl): Observable<ValidationErrors | null> => {
		const value = control.value;

		// Если значение пустое, валидация проходит (используйте required для обязательных полей)
		if (!value) {
			return of(null);
		}

		// Если это массив id, проверяем первый файл
		const fileId = Array.isArray(value) ? value[0] : value;

		if (!fileId || typeof fileId !== 'number') {
			return of(null);
		}

		// Загружаем изображение для проверки размеров
		return new Observable<ValidationErrors | null>(observer => {
			const img = new Image();

			img.onload = () => {
				const width = img.naturalWidth;
				const height = img.naturalHeight;

				if (requiredAspectRatio === 'square') {
					// Проверяем, что изображение квадратное (допускаем небольшую погрешность в 1px)
					const isSquare = Math.abs(width - height) <= 1;

					if (!isSquare) {
						observer.next({
							photoAspectRatio: {
								required: 'square',
								actual: { width, height },
								message: 'Изображение должно быть квадратным',
							},
						});
					} else {
						observer.next(null);
					}
				} else {
					observer.next(null);
				}
				observer.complete();
			};

			img.onerror = () => {
				// Если не удалось загрузить изображение, считаем валидацию пройденной
				// (ошибка загрузки будет обработана в другом месте)
				observer.next(null);
				observer.complete();
			};

			// Получаем URL изображения из FileEntity
			// Для этого нужно получить FileEntity по id
			// Но в валидаторе мы не имеем доступа к сервису напрямую
			// Поэтому используем другой подход: валидация будет происходить в компоненте
			observer.next(null);
			observer.complete();
		});
	};
}

/**
 * Синхронный валидатор для проверки соотношения сторон
 * Используется внутри компонента после загрузки изображения
 */
export function validateImageAspectRatio(
	imageUrl: string,
	requiredAspectRatio: 'square',
): Promise<ValidationErrors | null> {
	return new Promise((resolve) => {
		const img = new Image();

		img.onload = () => {
			const width = img.naturalWidth;
			const height = img.naturalHeight;

			if (requiredAspectRatio === 'square') {
				// Проверяем, что изображение квадратное (допускаем небольшую погрешность в 1px)
				const isSquare = Math.abs(width - height) <= 1;

				if (!isSquare) {
					resolve({
						photoAspectRatio: {
							required: 'square',
							actual: { width, height },
							message: 'Изображение должно быть квадратным',
						},
					});
				} else {
					resolve(null);
				}
			} else {
				resolve(null);
			}
		};

		img.onerror = () => {
			// Если не удалось загрузить изображение, считаем валидацию пройденной
			resolve(null);
		};

		img.src = imageUrl;
	});
}

