import { gql } from 'apollo-angular';

export const GET_COMPANY_BY_ID = gql`
	query GetCompanyById($id: Int!) {
		company(id: $id) {
			id
			name
			active
			code1c
			dateCreate
			hasAccountEnabledAccess
			hasAccountEnabledApi
			loyaltyScope
			ozonScope
			clients {
				department {
					title
				}
				responsible {
					shortName
					fullName
					active
					accountId
					photoFile {
						filename
						filepath
					}
				}
				id
				companyId
				departmentId
				potential
				callDurationLast30Days
				callLastDate
				monthsWithoutPurchase
				salesDynamics
				departmentCreatedDate
				responsibleAssignedDate
				purchaseFrequency
				monthsSinceCreation
				hitManagerPercent
				addresses {
					id
					addressString
					addressCustom
					city
					region
					country
					street
					cityArea
					settlement
					house
					flat
					postalCode
					geoLat
					geoLon
				}
				contacts {
					id
					name
					secondName
					lastName
					enabled

					phones {
						id
						phoneNumber
						ext
					}
				}
				accounts {
					id
					email
					active
					apiEnabled
				}
				contractors {
					id
					title
					inn
				}
			}
		}
	}
`;
