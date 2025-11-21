export interface WinterraAITokenResponse {
	success: boolean;
	data?: {
		access_token: string;
		refresh_token: string;
		token_type: string;
		expires_in: number;
		refresh_expires_in?: number;
	};
	// Поддержка старого формата (если токен на верхнем уровне)
	access_token?: string;
	refresh_token?: string;
	token_type?: string;
	expires_in?: number;
}

export interface WinterraAITaskMetadata {
	call_id: string;
	ext?: number;
	provider_id?: number;
	status?: number;
	company?: {
		id: number;
		name?: string;
	};
	client_id?: number;
	user?: {
		id: number;
		name?: string;
		lastName?: string;
	};
}

export interface WinterraAICreateTaskRequest {
	external_call_id?: string;
	audio_url: string;
	task_type: 'transcription' | 'analysis' | 'both';
	language?: string;
	call_date?: string;
	call_direction?: 'incoming' | 'outgoing';
	call_duration?: number;
	phone_number?: string;
	company_id?: number;
	manager_id?: number;
	custom_prompt?: string;
	webhook_url?: string;
	metadata?: WinterraAITaskMetadata;
}

export interface WinterraAICreateTaskResponse {
	success: boolean;
	data?: {
		task_id: string;
		status: string;
		created_at: string;
		estimated_time_seconds?: number;
	};
	// Поддержка старого формата (если данные на верхнем уровне)
	task_id?: string;
	status?: string;
	created_at?: string;
	estimated_time_seconds?: number;
}
