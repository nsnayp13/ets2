import { gql } from 'apollo-angular';

/**
 * Запрос списка контрагентов текущего аккаунта (contractorsAccountCtx).
 * Для формы создания возврата — выбор контрагента.
 */
export const GET_CONTRACTORS_ACCOUNT_CTX = gql`
	query GetContractorsAccountCtx {
		contractorsAccountCtx {
			id
			title
			code1c
			fullName
			inn
			kpp
		}
	}
`;
