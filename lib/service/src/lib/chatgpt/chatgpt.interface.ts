export interface ChatGptMessage {
	role: 'system' | 'user' | 'assistant';
	content: string;
}

export interface ChatGptResponse {
	choices: Array<{
		message: {
			content: string;
			role: string;
		};
	}>;
}

export interface ChatGptRequest {
	model: string;
	messages: ChatGptMessage[];
	response_format?: { type: 'json_object' };
	temperature?: number;
	max_tokens?: number;
}

export type ChatGptServiceOptions = Partial<ChatGptRequest>;
