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
			return Math.round(originalPrice * formula.multiplier);
		}
	}

	// Если ни одна формула не подошла, возвращаем null
	return null;
}

/**
 * Вычисляет цену с наценкой для PriceListUploadProductEntity
 * @param originalPrice - оригинальная цена
 * @param pricelist - прайс-лист с формулами
 * @returns цена с наценкой или null если формул нет или они не применимы
 */
export function calculateEmailUploadPriceWithMarkup(
	originalPrice: number,
	pricelist: { autoLoadingFormulas?: string[]; coef?: number | null },
): number | null {
	if (!pricelist?.autoLoadingFormulas || pricelist.autoLoadingFormulas.length === 0) {
		return null;
	}

	const calculatedPrice = calculatePriceWithMarkup(originalPrice, pricelist.autoLoadingFormulas);
	if (calculatedPrice == null) {
		return null;
	}

	const coef =
		typeof pricelist.coef === 'number' && Number.isFinite(pricelist.coef) ? pricelist.coef : 1;

	return Math.round(calculatedPrice * coef);
}

/**
 * Парсит количество из строки, извлекая числовое значение
 * Обрабатывает случаи вида ">10", "10+", "10", "10.5" и т.д.
 * @param quantityString - строка с количеством
 * @returns числовое значение количества или 0 если не удалось распарсить
 */
export function parseQuantity(quantityString: string): number {
	if (!quantityString || typeof quantityString !== 'string') {
		return 0;
	}

	// Убираем пробелы и приводим к нижнему регистру
	const cleanString = quantityString.trim().toLowerCase();

	// Извлекаем число из строки, игнорируя префиксы и суффиксы
	const numberMatch = cleanString.match(/(\d+(?:\.\d+)?)/);

	if (!numberMatch) {
		return 0;
	}

	const number = parseFloat(numberMatch[1]);

	// Проверяем, что число валидно
	if (isNaN(number) || !isFinite(number)) {
		return 0;
	}

	// Возвращаем целое число (округляем вниз для случаев типа "10.5")
	return Math.floor(number);
}
