import { gql } from 'apollo-angular';

/**
 * Запрос клиентов по include/exclude summary-фильтрам (для акций типа client).
 * Возвращает только id для подстановки в summary(filter: { clientIds }).
 */
export const GET_CLIENTS_IDS = gql`
	query GetClientsIds(
		$includeSummaryFilters: [RealizationSummaryFilterInputClientCtx!]
		$excludeSummaryFilters: [RealizationSummaryFilterInputClientCtx!]
	) {
		clients(
			includeSummaryFilters: $includeSummaryFilters
			excludeSummaryFilters: $excludeSummaryFilters
		) {
			id
		}
	}
`;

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
