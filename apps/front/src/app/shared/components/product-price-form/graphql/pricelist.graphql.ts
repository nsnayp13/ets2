import { gql } from 'apollo-angular';

// Запрос для получения одного прайс-листа
export const GET_PRICELIST = gql`
	query GetPricelist($id: Int!) {
		pricelist(id: $id) {
			id
			name
			status
			currencyId
			deliveryDays
			coef
			priceCode1c
			updateDays
			trusted
			departmentId
			typeId
			deliveryProb
			deliveryProbId
			minSum
			multiplicitySaleTemplateId
			autoLoadingFormulas
			autoLoadingEmail
			autoLoadingEnabled
			onecId
		}
	}
`;

// Запрос для получения всех прайс-листов
export const GET_PRICELISTS = gql`
	query GetPricelists {
		pricelists {
			id
			name
			status
			currencyId
			deliveryDays
			coef
			priceCode1c
			updateDays
			trusted
			departmentId
			department {
				id
				title
			}
			typeId
			deliveryProb
			deliveryProbId
			minSum
			multiplicitySaleTemplateId
			autoLoadingFormulas
			autoLoadingEmail
			autoLoadingEnabled
			onecId
			lastUpload {
				filename
				dateCreate
				status
				user {
					shortName
				}
				id
			}
			orderSum
			offersCount
		}
	}
`;

// Мутация для создания прайс-листа
export const CREATE_PRICELIST = gql`
	mutation CreatePricelist($input: PricelistCreateInput!) {
		createPricelist(input: $input) {
			id
			name
			status
			currencyId
			deliveryDays
			coef
			priceCode1c
			updateDays
			trusted
			departmentId
			typeId
			deliveryProb
			deliveryProbId
			minSum
			multiplicitySaleTemplateId
			autoLoadingFormulas
			autoLoadingEmail
			autoLoadingEnabled
			onecId
		}
	}
`;

// Мутация для обновления прайс-листа
export const UPDATE_PRICELIST = gql`
	mutation UpdatePricelist($input: PriceListUpdateInput!) {
		updatePricelist(input: $input) {
			id
			name
			status
			currencyId
			deliveryDays
			coef
			priceCode1c
			updateDays
			trusted
			departmentId
			typeId
			deliveryProb
			deliveryProbId
			minSum
			multiplicitySaleTemplateId
			autoLoadingFormulas
			autoLoadingEmail
			autoLoadingEnabled
			onecId
		}
	}
`;

// Мутация для создания прайс-листа в 1С
export const CREATE_PRICELIST_IN_1C = gql`
	mutation CreatePricelistIn1C($id: Int!) {
		createPricelistIn1C(id: $id) {
			id
			name
			status
			currencyId
			deliveryDays
			coef
			priceCode1c
			updateDays
			trusted
			departmentId
			typeId
			deliveryProb
			deliveryProbId
			minSum
			multiplicitySaleTemplateId
			autoLoadingFormulas
			autoLoadingEmail
			autoLoadingEnabled
		}
	}
`;
