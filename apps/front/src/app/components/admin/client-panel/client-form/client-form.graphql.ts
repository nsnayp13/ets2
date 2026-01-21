import { gql } from '@apollo/client';
import { ClientOutput } from '@common/back-gql/graphql';

export const GET_CLIENT = gql`
	query GetClient($id: Int!) {
		client(id: $id) {
			id
			potential
			companyId
			departmentId
			responsibleId
			statusId
			statusBrakComment
			completless
			description
			typeService {
				id
				name
				description
			}
			accountFirstDateCreate
			meetingLastDateCreate
			callFirstDate
			isHasAccountEnabled
			pontentialLabel
			createdAt
			infoFillPercent
			companyHasRealization
			info
			addresses {
				id
				addressString
				addressCustom
				city
				region
				country
				street
				cityArea
				settlement
				house
				flat
				postalCode
				geoLat
				geoLon
			}
		}
	}
`;

export const PATCH_CLIENT = gql`
	mutation PatchClient($input: ClientPatchInput!) {
		patchClient(input: $input) {
			id
			potential
			companyId
			departmentId
			responsibleId
			statusId
			statusBrakComment
			completless
			description
			typeService {
				id
				name
				description
			}
			accountFirstDateCreate
			meetingLastDateCreate
			callFirstDate
			isHasAccountEnabled
			pontentialLabel
			createdAt
			infoFillPercent
			companyHasRealization
			info
		}
	}
`;

export interface GetClientResponse {
	client: ClientOutput | null;
}

export interface PatchClientResponse {
	patchClient: ClientOutput;
}
