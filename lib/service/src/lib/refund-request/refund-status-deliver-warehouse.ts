/**
 * Статусы заявки на возврат, для которых менеджер обязан передать флаг «везти на склад / не везти».
 * Сопоставление по `refund_request_status.name` (как в БД), без жёстких id — id могут отличаться между окружениями.
 *
 * Учитываются названия, **регистронезависимо** содержащие:
 * «частично согласован», «предварительно согласован», либо «согласован» (в т.ч. «Согласован»).
 * Исключаются явные отрицательные формулировки («не согласован», «несогласован», «отклон»).
 */
export function refundStatusNameRequiresDeliverToWarehouse(name: string | null | undefined): boolean {
	const n = (name ?? '').toLowerCase().trim();
	if (!n) {
		return false;
	}
	if (n.includes('не согласован') || n.includes('несогласован')) {
		return false;
	}
	if (n.includes('отклон')) {
		return false;
	}
	if (n.includes('частично согласован')) {
		return true;
	}
	if (n.includes('предварительно согласован')) {
		return true;
	}
	if (n.includes('согласован')) {
		return true;
	}
	return false;
}
