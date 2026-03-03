import { gql } from 'apollo-angular';

/**
 * Запрос summary из RealizationResolver (корневой query).
 * Данные для таблицы акций по реализации.
 */
export const GET_REALIZATION_SUMMARY = gql`
	query GetRealizationSummary($filter: RealizationSummaryFilterInput!) {
		summary(filter: $filter) {
			clientId
			sum
			margin
			profit
			costsum
			month
			year
			day
			authorId
			departmentId
			sectionId
			brandId
			productId
			groupId
			client {
				id
				company {
					id
					name
				}
				responsible {
					id
					headUser {
						id
						shortName
					}
				}
			}
			author {
				id
				shortName
			}
			department {
				id
				title
			}
		}
	}
`;
