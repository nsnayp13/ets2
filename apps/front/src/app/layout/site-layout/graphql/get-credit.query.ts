import { gql } from 'apollo-angular';

/**
 * Запрос взаиморасчётов по компании текущего аккаунта.
 * Эквивалент siteapi getCredit (CreditRepository::getCompanyOperations).
 */
export const GET_CREDIT = gql`
  query GetCredit {
    getCredit {
      settlements {
        company_name
        dog_name
        doc
        period
        balance_beg
        debit
        credit1
        balance_end
      }
      credits {
        company_name
        dog_name
        doc
        period
        balance_beg
        debit
        credit1
        balance_end
      }
    }
  }
`;
