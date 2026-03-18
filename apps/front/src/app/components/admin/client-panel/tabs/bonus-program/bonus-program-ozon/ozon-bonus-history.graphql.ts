import { gql } from 'apollo-angular';

export const GET_OZON_HISTORY = gql`
	query GetOzonHistory($id: Int!) {
		ozon(id: $id) {
			id
			bonusHistory {
				id
				title
				userName
				type
				subtype
				date
				points
			}
		}
	}
`;

export interface OzonBonusHistory {
	id: number;
	title: string;
	userName?: string | null;
	type?: string | null;
	subtype?: string | null;
	date: string;
	points: number;
}

export interface GetOzonHistoryResponse {
	ozon: {
		id: number;
		bonusHistory: OzonBonusHistory[];
	} | null;
}

export interface GetOzonHistoryVariables {
	id: number;
}

export const CREATE_OZON_BONUS = gql`
	mutation CreateOzonBonus(
		$bonusPersonId: Int!
		$points: Int!
		$reason: String!
		$notifyBySms: Boolean
	) {
		createOzonBonus(
			bonusPersonId: $bonusPersonId
			points: $points
			reason: $reason
			notifyBySms: $notifyBySms
		) {
			id
			title
			userName
			type
			subtype
			date
			points
		}
	}
`;

export interface CreateOzonBonusResponse {
	createOzonBonus: OzonBonusHistory;
}

export interface CreateOzonBonusVariables {
	bonusPersonId: number;
	points: number;
	reason: string;
	notifyBySms?: boolean;
}
