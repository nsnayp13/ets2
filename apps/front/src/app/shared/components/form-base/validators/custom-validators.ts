import { AbstractControl, ValidatorFn, AsyncValidatorFn } from '@angular/forms';
import { Observable, of, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';

/**
 * Коллекция кастомных валидаторов для использования в формах
 */
export class CustomValidators {
	/**
	 * Валидатор для проверки положительного числа
	 */
	static positiveNumber(): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (control.value === null || control.value === undefined || control.value === '') {
				return null; // Если пустое, то валидация проходит (используйте required для обязательных полей)
			}

			const value = Number(control.value);
			if (isNaN(value) || value <= 0) {
				return { positiveNumber: { value: control.value } };
			}

			return null;
		};
	}

	/**
	 * Валидатор для проверки диапазона значений
	 */
	static range(min: number, max: number): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (control.value === null || control.value === undefined || control.value === '') {
				return null;
			}

			const value = Number(control.value);
			if (isNaN(value) || value < min || value > max) {
				return { range: { min, max, actual: control.value } };
			}

			return null;
		};
	}

	/**
	 * Валидатор для проверки кратности числа
	 */
	static multipleOf(divisor: number): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (control.value === null || control.value === undefined || control.value === '') {
				return null;
			}

			const value = Number(control.value);
			if (isNaN(value) || value % divisor !== 0) {
				return { multipleOf: { divisor, value: control.value } };
			}

			return null;
		};
	}

	/**
	 * Валидатор для проверки уникального названия (симуляция проверки на сервере)
	 */
	static uniqueName(_excludeId?: number): AsyncValidatorFn {
		return (control: AbstractControl): Observable<{ [key: string]: unknown } | null> => {
			if (!control.value || control.value.length < 2) {
				return of(null);
			}

			// Симуляция задержки сетевого запроса
			return timer(300).pipe(
				switchMap(() => {
					// Симуляция проверки на сервере
					// В реальном приложении здесь был бы HTTP запрос
					const existingNames = ['Прайс 1', 'Прайс 2', 'Тестовый прайс'];
					const nameExists = existingNames.some(
						name => name.toLowerCase() === control.value.toLowerCase(),
					);

					if (nameExists) {
						return of({ uniqueName: { value: control.value } });
					}
					return of(null);
				}),
			);
		};
	}

	/**
	 * Валидатор для проверки допустимых символов в коде 1С
	 */
	static validCode1C(): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (!control.value) {
				return null;
			}

			// Разрешаем только буквы, цифры, дефисы и подчеркивания
			const validPattern = /^[a-zA-Z0-9_-]+$/;
			if (!validPattern.test(control.value)) {
				return { validCode1C: { value: control.value } };
			}

			return null;
		};
	}

	/**
	 * Валидатор для проверки процентного значения (0-100)
	 */
	static percentage(): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (control.value === null || control.value === undefined || control.value === '') {
				return null;
			}

			const value = Number(control.value);
			if (isNaN(value) || value < 0 || value > 100) {
				return { percentage: { value: control.value } };
			}

			return null;
		};
	}

	/**
	 * Валидатор для проверки коэффициента (должен быть больше 0 и меньше 10)
	 */
	static coefficient(): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (control.value === null || control.value === undefined || control.value === '') {
				return null;
			}

			const value = Number(control.value);
			if (isNaN(value) || value <= 0 || value >= 10) {
				return { coefficient: { value: control.value } };
			}

			return null;
		};
	}

	/**
	 * Валидатор для проверки минимальной суммы (денежный формат)
	 */
	static minSum(): ValidatorFn {
		return (control: AbstractControl): { [key: string]: unknown } | null => {
			if (!control.value) {
				return null;
			}

			// Проверяем формат суммы: число с максимум 2 знаками после запятой
			const moneyPattern = /^\d+(\.\d{1,2})?$/;
			if (!moneyPattern.test(control.value)) {
				return { minSum: { value: control.value } };
			}

			const value = Number(control.value);
			if (value <= 0) {
				return { minSum: { value: control.value } };
			}

			return null;
		};
	}
}

/**
 * Хелпер для создания сообщений об ошибках для кастомных валидаторов
 */
export class CustomValidatorErrorMessages {
	static getErrorMessage(errorKey: string, errorValue: unknown): string {
		switch (errorKey) {
			case 'positiveNumber':
				return 'Значение должно быть положительным числом';
			case 'range': {
				const rangeError = errorValue as { min: number; max: number; actual: unknown };
				return `Значение должно быть от ${rangeError.min} до ${rangeError.max}`;
			}
			case 'multipleOf': {
				const multipleError = errorValue as { divisor: number; value: unknown };
				return `Значение должно быть кратно ${multipleError.divisor}`;
			}
			case 'uniqueName':
				return 'Это название уже используется';
			case 'validCode1C':
				return 'Код может содержать только буквы, цифры, дефисы и подчеркивания';
			case 'percentage':
				return 'Значение должно быть от 0 до 100';
			case 'coefficient':
				return 'Коэффициент должен быть от 0 до 10';
			case 'minSum':
				return 'Введите корректную сумму (например: 100.50)';
			case 'potentialMin': {
				const minErr = errorValue as { minAllowed: number };
				return `Нельзя поставить меньше зафиксированного ${minErr.minAllowed?.toLocaleString?.('ru-RU') ?? minErr.minAllowed} ₽`;
			}
			case 'photoAspectRatio': {
				const aspectError = errorValue as {
					required: string;
					actual: { width: number; height: number };
					message: string;
				};
				return aspectError.message || 'Изображение должно быть квадратным';
			}
			case 'emailExists':
			case 'phoneExists': {
				const takenError = errorValue as { message?: string };
				return takenError?.message ?? 'Значение уже используется';
			}
			default:
				return 'Некорректное значение';
		}
	}
}
