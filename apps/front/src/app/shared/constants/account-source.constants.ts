/**
 * Опции источника регистрации (source_id) для аккаунта.
 * Общая константа для форм и таблиц (client-create-wizard, client-layout и др.).
 */
export type AccountSourceOption = { label: string; value: number | null };

export const ACCOUNT_SOURCE_OPTIONS: readonly AccountSourceOption[] = [
	{ label: 'Не указан', value: null },
	{ label: 'Нас нашли - неизвестно как', value: 3 },
	{ label: 'Нас нашли - Авито', value: 4 },
	{ label: 'Нас нашли - Яндекс.Директ', value: 5 },
	{ label: 'От аггрегатчика', value: 6 },
	{ label: 'Мы нашли - уже был в базе', value: 1 },
	{ label: 'Мы нашли - Яндекс', value: 7 },
	{ label: 'Мы нашли - Авито', value: 8 },
	{ label: 'Мы нашли - Сбис', value: 9 },
	{ label: 'Мы нашли - HeadHunter', value: 10 },
	{ label: 'Мы нашли - прочее', value: 2 },
] as const;

/** Возвращает название (label) по value source_id или пустую строку */
export function getAccountSourceLabel(value: number | null | undefined): string {
	if (value == null) return '';
	const opt = ACCOUNT_SOURCE_OPTIONS.find(o => o.value === value);
	return opt?.label ?? '';
}
