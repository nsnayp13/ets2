import { gql } from 'apollo-angular';

/** Детали УПД из OData по Ref_Key (guid 1С), см. `Realization.onecId`. */
export const FIND_UPD_DOCUMENT_BY_ONEC_ID = gql`
	query FindUpdDocumentByOnecId($contractorCode: String!, $onecId: String!) {
		findUpdDocumentByOnecId(contractorCode: $contractorCode, onecId: $onecId) {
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
					nomenclatureRefKey
					nomenclatureCode
					productId
					brandId
					manufacturerCode
					manufacturer
					article
					onecArticle
					nomenclatureName
					quantity
					quantityReturnedRegister
					quantityAvailableForReturn
					price
					sum
					vat
					gtdNumber
				}
			}
		}
	}
`;
