import { gql } from 'apollo-angular';

export const GET_CALLS = gql`
	query GetCalls($filter: CallFilterInput) {
		calls(filter: $filter) {
			id
			phoneNumber
			ext
			duration
			dateCreate
			linkRecord
			user {
				id
				shortName
			}
			provider {
				id
				name
			}
			client {
				id
				company {
					id
					name
				}
				responsible {
					section { title }
					department { title }
				}
			}
		}
	}
`;

export interface GetCallsQueryVariables {
	filter?: {
		period?: [Date, Date];
		userIds?: number[];
		clientIds?: number[];
		limit?: number;
	};
}

export interface CallRow {
	id: string;
	phoneNumber: string | null;
	ext: number | null;
	duration: number | null;
	dateCreate: string | null;
	linkRecord: string | null;
	linkRecordFullUrl: string | null;
	userShortName: string | null;
	providerTitle: string | null;
	clientCompanyName: string | null;
	responsibleSectionTitle: string | null;
	responsibleDepartmentTitle: string | null;
}

export interface GetCallsQueryResult {
	calls: Array<{
		id: string;
		phoneNumber?: string | null;
		ext?: number | null;
		duration?: number | null;
		dateCreate?: string | null;
		linkRecord?: string | null;
		user?: { id: number; shortName?: string | null } | null;
		provider?: { id: number; name?: string | null } | null;
		client?: {
			id: number;
			company?: { id: number; name?: string | null } | null;
			responsible?: {
				section?: { title?: string | null } | null;
				department?: { title?: string | null } | null;
			} | null;
		} | null;
	}>;
}

export function mapCallToRow(
	c: GetCallsQueryResult['calls'][0],
	getFullUrl: (path: string | null) => string | null,
): CallRow {
	return {
		id: c.id,
		phoneNumber: c.phoneNumber ?? null,
		ext: c.ext ?? null,
		duration: c.duration ?? null,
		dateCreate: c.dateCreate ?? null,
		linkRecord: c.linkRecord ?? null,
		linkRecordFullUrl: getFullUrl(c.linkRecord ?? null),
		userShortName: c.user?.shortName ?? null,
		providerTitle: c.provider?.name ?? null,
		clientCompanyName: c.client?.company?.name ?? null,
		responsibleSectionTitle: c.client?.responsible?.section?.title ?? null,
		responsibleDepartmentTitle: c.client?.responsible?.department?.title ?? null,
	};
}
