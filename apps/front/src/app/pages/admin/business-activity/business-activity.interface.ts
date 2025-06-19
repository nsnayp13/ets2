import { ClientResponsibleReportResponseDto } from '@common/back/models/app/models/client-responsible-report-response-dto';

export interface ClientResponsibleReportResponseDtoWithCustomerId
	extends ClientResponsibleReportResponseDto {
	userCustomerId?: number | null;
}

export interface BusinessActivityRow {
	off: number;
	plan: number | null;
	fact: number | null;
}

export interface ProcessedBusinessActivity extends ClientResponsibleReportResponseDto {
	calls: BusinessActivityRow[];
	fills: BusinessActivityRow[];
	sells: BusinessActivityRow[];
	callsOff: number;
	fillsOff: number;
	sellsOff: number;
	callsOffProgress: number;
	fillsOffProgress: number;
	sellsOffProgress: number;
	userCustomerId: number | null;
	isOpen: boolean;
}
