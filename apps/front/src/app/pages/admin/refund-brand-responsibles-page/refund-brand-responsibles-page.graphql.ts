import { gql } from 'apollo-angular';

export const GET_REFUND_BRAND_RESPONSIBLES = gql`
	query GetRefundBrandResponsibles {
		refundBrandResponsibles {
			id
			userId
			brandId
			user {
				id
				name
				secondName
				lastName
				email
			}
			brand {
				id
				name
				code
			}
		}
	}
`;

export const CREATE_REFUND_BRAND_RESPONSIBLE = gql`
	mutation CreateRefundBrandResponsible($input: RefundBrandResponsibleCreateInput!) {
		createRefundBrandResponsible(input: $input) {
			id
			userId
			brandId
		}
	}
`;

export const UPDATE_REFUND_BRAND_RESPONSIBLE = gql`
	mutation UpdateRefundBrandResponsible($input: RefundBrandResponsibleUpdateInput!) {
		updateRefundBrandResponsible(input: $input) {
			id
			userId
			brandId
		}
	}
`;

export const DELETE_REFUND_BRAND_RESPONSIBLE = gql`
	mutation DeleteRefundBrandResponsible($id: Int!) {
		deleteRefundBrandResponsible(id: $id)
	}
`;

export const GET_REFUND_DOCUMENTS = gql`
	query GetRefundDocuments($refundBrandResponsibleId: Int) {
		refundDocuments(refundBrandResponsibleId: $refundBrandResponsibleId) {
			id
			refundBrandResponsibleId
			fileName
			filePath
		}
	}
`;

export const UPLOAD_REFUND_DOCUMENT = gql`
	mutation UploadRefundDocument($input: RefundDocumentUploadInput!) {
		uploadRefundDocument(input: $input) {
			id
			fileName
			filePath
		}
	}
`;

export const DELETE_REFUND_DOCUMENT = gql`
	mutation DeleteRefundDocument($id: Int!) {
		deleteRefundDocument(id: $id)
	}
`;
