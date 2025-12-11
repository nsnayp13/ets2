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

export const PATCH_CLIENT = gql`
	mutation PatchClient($input: ClientPatchInput!) {
		patchClient(input: $input) {
			id
			potential
			companyId
			departmentId
			responsibleId
			accountFirstDateCreate
			meetingLastDateCreate
			callFirstDate
			isHasAccountEnabled
			pontentialLabel
			createdAt
			infoFillPercent
			companyHasRealization
		}
	}
`;

export interface GetClientResponse {
	client: ClientOutput | null;
}

export interface PatchClientResponse {
	patchClient: ClientOutput;
}
