import { gql } from 'apollo-angular';

export const GET_STO_REPAIR_BOARD = gql`
	query GetStoRepairBoard {
		stoRepairBoard {
			allowCrossPostRepair
			posts {
				id
				code
				name
				responsibleName
				sortOrder
				isActive
			}
			jobs {
				id
				name
				car
				plannedPickupAt
				nameplate
				warehouseReceivedAt
				warehouseDriverName
				repairDispatchedAt
				repairDriverName
				returnedToWarehouseAt
				returnDriverName
				colorId
				repairKanbanColumnId
				arrivalToStoAt
				diagnosticDone
				needsReplan
				repairApprovalExpiresAt
				repairConfirmedAt
				repairReservedAt
				dateCreate
				dateModified
				stageDiagnostic {
					status
					postId
					startSlot
					duration
				}
				stageRepair {
					status
					postId
					startSlot
					duration
				}
			}
		}
	}
`;

export const SAVE_STO_REPAIR_JOBS = gql`
	mutation SaveStoRepairJobs($input: [StoRepairJobSaveInput!]!) {
		saveStoRepairJobs(input: $input) {
			id
		}
	}
`;

export const DELETE_STO_REPAIR_JOB = gql`
	mutation DeleteStoRepairJob($jobId: String!) {
		deleteStoRepairJob(jobId: $jobId)
	}
`;
