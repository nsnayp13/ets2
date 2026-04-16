import { gql } from 'apollo-angular';

/**
 * Запрос УПД и контактов по контрагенту и периоду (findUpds).
 * Поля — латиница (схема/кодоген). После generate:back-gql типы в @common/back-gql/graphql.
 */
export const FIND_UPDS = gql`
	query FindUpds($contractorCode: String!, $dateBegin: String!, $dateEnd: String!) {
		findUpds(contractorCode: $contractorCode, dateBegin: $dateBegin, dateEnd: $dateEnd) {
			updDocuments {
				realizationId
				documentNumber
				documentDate
				onecId
				contractorCode
				contractorName
				sourceDocumentNumber
				sourceDocumentDate
				organization
				operationType
				baseDocument
				directorFullName
				directorPosition
				hasBase
				products {
					list {
						nomenclatureCode
						manufacturerCode
						manufacturer
						article
						onecArticle
						nomenclatureName
						quantity
						price
						sum
						vat
						gtdNumber
					}
				}
				recentRequestIds {
					id
					uid
					date
				}
			}
			contacts {
				list {
					fullName
					fullNameRp
					fullNameShort
					position
					positionRp
				}
			}
		}
	}
`;
