/**
 * Дефолтные настройки брендов и rate для бонусных программ (по образцу etsgroup9).
 * Используются при создании новой бонусной программы компании и при создании участника Ozon.
 */
export interface DefaultBrandRate {
	brandId: number;
	rate: number;
}

/**
 * В БД и API хранится rate 10 = 1% (семантика: 10 означает 1 процент).
 * Дефолтные бренды и rate при создании программы / участника (как в etsgroup9).
 */
export const DEFAULT_BRAND_RATES: DefaultBrandRate[] = [
	{ brandId: 24, rate: 10 },       // ER
	{ brandId: 3187, rate: 10 },    // KACMAZLAR
	{ brandId: 48, rate: 10 },      // SACHS
	{ brandId: 202, rate: 10 },     // WICHMANN
	{ brandId: 344903, rate: 10 },  // WIRKSAM
	{ brandId: 2, rate: 10 },       // ZF
];

/** Дефолтный rate для одной новой строки (1% = в БД хранится 10). */
export const DEFAULT_RATE = 10;
