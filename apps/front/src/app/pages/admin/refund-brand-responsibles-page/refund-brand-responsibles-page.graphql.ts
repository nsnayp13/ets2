import { gql } from 'apollo-angular';

export const GET_REFUND_BRAND_RESPONSIBLES = gql`
	query GetRefundBrandResponsibles {
		refundBrandResponsibles {
			id
			userId
			brandId
			fileIds
			user {
				id
				shortName
				fullName
				name
				secondName
				lastName
				department {
					id
					title
				}
			}
			brand {
				id
				name
				code
			}
			files {
				id
				filename
				filepath
				mimeType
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
			fileIds
			files {
				id
				filename
			}
		}
	}
`;

export const UPDATE_REFUND_BRAND_RESPONSIBLE = gql`
	mutation UpdateRefundBrandResponsible($input: RefundBrandResponsibleUpdateInput!) {
		updateRefundBrandResponsible(input: $input) {
			id
			userId
			brandId
			fileIds
			files {
				id
				filename
			}
		}
	}
`;

export const DELETE_REFUND_BRAND_RESPONSIBLE = gql`
	mutation DeleteRefundBrandResponsible($id: Int!) {
		deleteRefundBrandResponsible(id: $id)
	}
`;
