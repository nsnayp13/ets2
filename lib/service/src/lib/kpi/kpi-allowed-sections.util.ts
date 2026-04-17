import { EntityManager } from '@mikro-orm/postgresql';
import { SectionEntity } from '../section/section.entity';
import { UserEntity } from '../user/user.entity';
import { UserAccessDivisionEntity } from '../user/user-access-division.entity';

/**
 * Право компонента (ключ в `req.componentRightsKeys` / profile): видимость сумм KPI по всем секциям.
 * Раньше проверялось на фронте (`kpi_view_sum`).
 */
export const KPI_VIEW_SUM_COMPONENT_KEY = 'kpi_view_sum';

/**
 * Секции, доступные пользователю в KPI (как siteapi / stat-monitor):
 * руководитель секции (`userHead`) и все дочерние по `parent`, плюс `user_access_division_site`.
 */
export async function getKpiAllowedSectionIdsForUser(
	em: EntityManager,
	userId: number,
): Promise<number[]> {
	if (!Number.isInteger(userId) || userId < 1) {
		return [];
	}

	const ids = new Set<number>();

	const headSections = await em.find(
		SectionEntity,
		{ userHead: { id: userId } },
		{ fields: ['id'] },
	);
	for (const s of headSections) {
		ids.add(s.id);
	}

	const allSections = await em.find(SectionEntity, {}, { fields: ['id'], populate: ['parent'] });

	let added = true;
	while (added) {
		added = false;
		for (const s of allSections) {
			if (ids.has(s.id)) {
				continue;
			}
			const pid = s.parent?.id;
			if (pid != null && ids.has(pid)) {
				ids.add(s.id);
				added = true;
			}
		}
	}

	const accessRows = await em.find(
		UserAccessDivisionEntity,
		{ user: { id: userId } },
		{ fields: ['division'], populate: ['division'] },
	);
	for (const row of accessRows) {
		if (row.division?.id) {
			ids.add(row.division.id);
		}
	}

	return [...ids];
}

/**
 * Итоговый список id секций для UI KPI (абсолютные суммы, drawer): при {@link KPI_VIEW_SUM_COMPONENT_KEY}
 * — все секции; иначе {@link getKpiAllowedSectionIdsForUser} плюс секция пользователя (`user.section`).
 */
export async function resolveManagerKpiAllowedSectionIds(
	em: EntityManager,
	userId: number,
	componentRightsKeys: readonly string[],
): Promise<number[]> {
	if (!Number.isInteger(userId) || userId < 1) {
		return [];
	}

	if (componentRightsKeys.includes(KPI_VIEW_SUM_COMPONENT_KEY)) {
		const all = await em.find(SectionEntity, {}, { fields: ['id'] });
		return [...new Set(all.map(s => s.id))]
			.filter(id => Number.isFinite(id))
			.sort((a, b) => a - b);
	}

	const ids = new Set(await getKpiAllowedSectionIdsForUser(em, userId));
	const user = await em.findOne(UserEntity, { id: userId }, { populate: ['section'] });
	const ownSid = user?.section?.id;
	if (ownSid != null && Number.isFinite(ownSid)) {
		ids.add(ownSid);
	}
	return [...ids].sort((a, b) => a - b);
}
