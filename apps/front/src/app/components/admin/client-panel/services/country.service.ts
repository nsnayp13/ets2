import { Injectable } from '@angular/core';

export interface Country {
	name: string;
	code: string;
}

@Injectable({ providedIn: 'root' })
export class CountryService {
	private countries: Country[] = [
		{ name: 'Россия', code: 'RU' },
		{ name: 'Казахстан', code: 'KZ' },
		{ name: 'Беларусь', code: 'BY' },
		{ name: 'Украина', code: 'UA' },
		{ name: 'Узбекистан', code: 'UZ' },
		{ name: 'Кыргызстан', code: 'KG' },
		{ name: 'Таджикистан', code: 'TJ' },
		{ name: 'Туркменистан', code: 'TM' },
		{ name: 'Армения', code: 'AM' },
		{ name: 'Азербайджан', code: 'AZ' },
		{ name: 'Грузия', code: 'GE' },
		{ name: 'Молдова', code: 'MD' },
		{ name: 'Латвия', code: 'LV' },
		{ name: 'Литва', code: 'LT' },
		{ name: 'Эстония', code: 'EE' },
		{ name: 'США', code: 'US' },
		{ name: 'Великобритания', code: 'GB' },
		{ name: 'Германия', code: 'DE' },
		{ name: 'Франция', code: 'FR' },
		{ name: 'Италия', code: 'IT' },
		{ name: 'Испания', code: 'ES' },
		{ name: 'Польша', code: 'PL' },
		{ name: 'Китай', code: 'CN' },
		{ name: 'Япония', code: 'JP' },
		{ name: 'Южная Корея', code: 'KR' },
		{ name: 'Индия', code: 'IN' },
		{ name: 'Турция', code: 'TR' },
		{ name: 'Иран', code: 'IR' },
		{ name: 'Саудовская Аравия', code: 'SA' },
		{ name: 'ОАЭ', code: 'AE' },
		{ name: 'Катар', code: 'QA' },
		{ name: 'Кувейт', code: 'KW' },
		{ name: 'Оман', code: 'OM' },
		{ name: 'Бахрейн', code: 'BH' },
		{ name: 'Египет', code: 'EG' },
		{ name: 'Израиль', code: 'IL' },
		{ name: 'ЮАР', code: 'ZA' },
		{ name: 'Бразилия', code: 'BR' },
		{ name: 'Аргентина', code: 'AR' },
		{ name: 'Мексика', code: 'MX' },
		{ name: 'Канада', code: 'CA' },
		{ name: 'Австралия', code: 'AU' },
		{ name: 'Новая Зеландия', code: 'NZ' },
		{ name: 'Сингапур', code: 'SG' },
		{ name: 'Малайзия', code: 'MY' },
		{ name: 'Таиланд', code: 'TH' },
		{ name: 'Вьетнам', code: 'VN' },
		{ name: 'Индонезия', code: 'ID' },
		{ name: 'Филиппины', code: 'PH' },
		{ name: 'Нидерланды', code: 'NL' },
		{ name: 'Бельгия', code: 'BE' },
		{ name: 'Швейцария', code: 'CH' },
		{ name: 'Австрия', code: 'AT' },
		{ name: 'Швеция', code: 'SE' },
		{ name: 'Норвегия', code: 'NO' },
		{ name: 'Дания', code: 'DK' },
		{ name: 'Финляндия', code: 'FI' },
		{ name: 'Португалия', code: 'PT' },
		{ name: 'Греция', code: 'GR' },
		{ name: 'Чехия', code: 'CZ' },
		{ name: 'Венгрия', code: 'HU' },
		{ name: 'Румыния', code: 'RO' },
		{ name: 'Болгария', code: 'BG' },
		{ name: 'Хорватия', code: 'HR' },
		{ name: 'Сербия', code: 'RS' },
		{ name: 'Словакия', code: 'SK' },
		{ name: 'Словения', code: 'SI' },
	];

	/**
	 * Получить список всех стран
	 * @returns Promise с массивом стран
	 */
	getCountries(): Promise<Country[]> {
		return Promise.resolve([...this.countries]);
	}

	/**
	 * Получить страну по коду
	 * @param code - код страны (ISO 3166-1 alpha-2)
	 * @returns страна или undefined
	 */
	getCountryByCode(code: string): Country | undefined {
		return this.countries.find(country => country.code === code);
	}

	/**
	 * Поиск стран по названию
	 * @param query - поисковый запрос
	 * @returns массив найденных стран
	 */
	searchCountries(query: string): Country[] {
		const lowerQuery = query.toLowerCase();
		return this.countries.filter(
			country =>
				country.name.toLowerCase().includes(lowerQuery) ||
				country.code.toLowerCase().includes(lowerQuery),
		);
	}
}
