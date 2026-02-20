import { gql } from 'apollo-angular';

/**
 * Запрос взаиморасчётов и дебиторской задолженности по компании текущего аккаунта.
 * Эквивалент siteapi getCredit (CreditRepository::getCompanyOperations).
 * Поля как в старом проекте: отсрочка, ПДЗ, ОДЗ, ГДЗ, срок оплаты, дней просрочено.
 */
export const GET_CREDIT = gql`
  query GetCredit {
    getCredit {
      settlements {
        company_name
        dog_name
        doc
        period
        debt_payment_term
        due_date
        balance_beg
        debit
        credit1
        balance_end
        odz
        pdz
        gdz
        days_past_due
      }
      credits {
        company_name
        dog_name
        doc
        period
        debt_payment_term
        due_date
        balance_beg
        debit
        credit1
        balance_end
        odz
        pdz
        gdz
        days_past_due
      }
    }
  }
`;
