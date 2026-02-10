import { inject, Injectable } from '@angular/core';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';

/** Ключ права на редактирование бонусных программ и Ozon (как changeResponsible для ответственного). */
export const BONUS_PROGRAM_EDIT_RIGHT = 'bonus_program_edit';

/**
 * Права панели клиента. Проверка по ключу права так же, как в client-form (например changeResponsible).
 * Для бонусных программ и Ozon используется ключ BONUS_PROGRAM_EDIT_RIGHT.
 */
@Injectable({ providedIn: 'root' })
export class ClientPanelPermissionsService {
	private readonly userStore = inject(UserSignalStore);

	/**
	 * Есть ли у пользователя право с указанным ключом (имя из componentRights).
	 */
	hasRight(rightKey: string): boolean {
		return !!this.userStore.user()?.componentRights?.some(c => c.name === rightKey);
	}
}
