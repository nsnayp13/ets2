import { gql } from 'apollo-angular';
import {
	MeetingOutput,
	MeetingCreateInput,
	MeetingUpdateInput,
	MeetingFilterInput,
} from '@common/back-gql/graphql';

export const GET_MEETING = gql`
	query GetMeeting($id: Float!) {
		meeting(id: $id) {
			id
			clientId
			addressId
			userId
			text1
			text2
			text3
			date
			description
			dateCreate
			potential
			wirksam
			aggregateId
			aggregate
			fileIds
			files {
				id
				filename
				filepath
				mimeType
				saved
			}
		}
	}
`;

export const GET_MEETINGS = gql`
	query GetMeetings($filter: MeetingFilterInput) {
		meetings(filter: $filter) {
			id
			clientId
			addressId
			userId
			text1
			text2
			text3
			date
			description
			dateCreate
			potential
			wirksam
			aggregateId
			aggregate
			fileIds
		}
	}
`;

export const CREATE_MEETING = gql`
	mutation CreateMeeting($input: MeetingCreateInput!) {
		createMeeting(input: $input) {
			id
			clientId
			addressId
			userId
			text1
			text2
			text3
			date
			description
			dateCreate
			potential
			wirksam
			aggregateId
			aggregate
			fileIds
			files {
				id
				filename
				filepath
				mimeType
				saved
			}
		}
	}
`;

export const UPDATE_MEETING = gql`
	mutation UpdateMeeting($input: MeetingUpdateInput!) {
		updateMeeting(input: $input) {
			id
			clientId
			addressId
			userId
			text1
			text2
			text3
			date
			description
			dateCreate
			potential
			wirksam
			aggregateId
			aggregate
			fileIds
			files {
				id
				filename
				filepath
				mimeType
				saved
			}
		}
	}
`;

export interface GetMeetingResponse {
	meeting: MeetingOutput | null;
}

export interface GetMeetingVariables {
	id: number;
}

export interface GetMeetingsResponse {
	meetings: MeetingOutput[];
}

export interface GetMeetingsVariables {
	filter?: MeetingFilterInput;
}

export interface CreateMeetingResponse {
	createMeeting: MeetingOutput;
}

export interface CreateMeetingVariables {
	input: MeetingCreateInput;
}

export interface UpdateMeetingResponse {
	updateMeeting: MeetingOutput;
}

export interface UpdateMeetingVariables {
	input: MeetingUpdateInput;
}
