/**
 * Утилита для расчета цены с наценкой на основе формул
 * Формулы имеют вид: price<8000&&price*1.15, price>=8000&&price<18000&&price*1.12, price>=18000&&price*1.1
 */

export interface PriceFormula {
	condition: string;
	multiplier: number;
}

/**
 * Парсит строку формулы в объект с условием и множителем
 * @param formula - строка формулы вида "price<8000&&price*1.15"
 * @returns объект с условием и множителем или null если формула невалидна
 */
export function parsePriceFormula(formula: string): PriceFormula | null {
	try {
		// Убираем лишние пробелы
		const cleanFormula = formula.trim();

		// Ищем множитель в конце формулы (после последнего *)
		const lastMultiplyIndex = cleanFormula.lastIndexOf('*');
		if (lastMultiplyIndex === -1) {
			return null;
		}

		// Извлекаем множитель
		const multiplierPart = cleanFormula.substring(lastMultiplyIndex + 1);
		const multiplier = parseFloat(multiplierPart);

		if (isNaN(multiplier) || multiplier <= 0) {
			return null;
		}

		// Извлекаем условие (все до последнего *)
		const condition = cleanFormula.substring(0, lastMultiplyIndex).trim();

		return {
			condition,
			multiplier,
		};
	} catch (error) {
		console.error('Ошибка при парсинге формулы:', formula, error);
		return null;
	}
}

/**
 * Проверяет, выполняется ли условие для данной цены
 * @param condition - условие вида "price<8000" или "price>=8000&&price<18000"
 * @param price - цена для проверки
 * @returns true если условие выполняется
 */
export function evaluateCondition(condition: string, price: number): boolean {
	try {
		// Заменяем price на значение и выполняем выражение
		const expression = condition.replace(/price/g, price.toString());

		// Безопасное выполнение выражения
		// Используем Function constructor для изоляции контекста
		const result = new Function('return ' + expression)();

		return Boolean(result);
	} catch (error) {
		console.error('Ошибка при выполнении условия:', condition, error);
		return false;
	}
}

/**
 * Вычисляет цену с наценкой на основе массива формул
 * @param originalPrice - оригинальная цена
 * @param formulas - массив формул для расчета наценки
 * @returns цена с наценкой или null если ни одна формула не подошла
 */
export function calculatePriceWithMarkup(originalPrice: number, formulas: string[]): number | null {
	if (!formulas || formulas.length === 0) {
		return null;
	}

	// Парсим все формулы
	const parsedFormulas = formulas
		.map(formula => parsePriceFormula(formula))
		.filter((formula): formula is PriceFormula => formula !== null);

	if (parsedFormulas.length === 0) {
		return null;
	}

	// Ищем первую подходящую формулу
	for (const formula of parsedFormulas) {
		if (evaluateCondition(formula.condition, originalPrice)) {
			return originalPrice * formula.multiplier;
		}
	}

	// Если ни одна формула не подошла, возвращаем null
	return null;
}

/**
 * Вычисляет цену с наценкой для EmailUploadEntity
 * @param originalPrice - оригинальная цена
 * @param pricelist - прайс-лист с формулами
 * @returns цена с наценкой или null если формул нет или они не применимы
 */
export function calculateEmailUploadPriceWithMarkup(
	originalPrice: number,
	pricelist: { autoLoadingFormulas?: string[] },
): number | null {
	if (!pricelist?.autoLoadingFormulas || pricelist.autoLoadingFormulas.length === 0) {
		return null;
	}

	return calculatePriceWithMarkup(originalPrice, pricelist.autoLoadingFormulas);
}
