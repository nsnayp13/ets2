export interface ExtCreateOrderParamsDto {
	comment: string;
}

export type ExtCreateOrderResponseDto = [true];

export interface ExtCreateOrderErrorDto {
	error: true;
	errorCode: 400;
	description?: string;
}
