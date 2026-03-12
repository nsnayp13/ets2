import { gql } from 'apollo-angular';

export const GET_PARTNER_PERIOD_TYPES = gql`
	query GetPartnerPeriodTypes {
		partnerPeriodTypes {
			id
			name
		}
	}
`;

export const GET_PARTNER_PERIOD_MAPS = gql`
	query GetPartnerPeriodMaps($filter: PartnerPeriodMapFilterInput) {
		partnerPeriodMaps(filter: $filter) {
			id
			periodTypeId
			fromId
			toId
			days
		}
	}
`;

export const SAVE_PARTNER_PERIOD_MAP_DIRECTIONS = gql`
	mutation SavePartnerPeriodMapDirections($input: PartnerPeriodMapSaveDirectionsInput!) {
		savePartnerPeriodMapDirections(input: $input) {
			id
			periodTypeId
			fromId
			toId
			days
		}
	}
`;
