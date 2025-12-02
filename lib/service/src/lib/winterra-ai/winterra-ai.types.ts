export interface WinterraAITokenResponse {
	success: boolean;
	data: {
		access_token: string;
		refresh_token: string;
		token_type: string;
		expires_in: number;
		refresh_expires_in?: number;
	};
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
	client_created_at?: string;
	is_first_call?: boolean;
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

// Ответ от API WinterraAI при создании задачи
export interface WinterraAICreateTaskResponse {
	success: boolean;
	data: {
		task_id: string;
		status: string;
		created_at?: string;
		message?: string;
		company_id?: number | null;
		manager_id?: number | null;
		estimated_time_seconds?: number;
	};
}

// Тип возврата метода createTask (упрощенный формат для удобства использования)
export interface WinterraAICreateTaskResult {
	success: boolean;
	task_id: string;
	status: string;
	created_at: string;
	estimated_time_seconds?: number;
}

// Ответ от API WinterraAI при получении задачи
export interface WinterraAIGetTaskResponse {
	success: boolean;
	data: {
		task_id: string;
		status: string;
		audio_url?: string;
		language?: string;
		created_at?: string;
		processing_time_seconds?: number;
		result?: {
			transcript?: string;
			analysis?: unknown;
		};
		cost?: {
			transcription?: number;
			analysis?: number;
			total?: number;
		};
		completed_at?: string;
		metadata?: WinterraAITaskMetadata;
	};
}
