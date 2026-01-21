export interface ChatGptMessage {
	role: 'system' | 'user' | 'assistant' | 'tool';
	content: string | null;
	tool_call_id?: string; // Для role='tool'
	tool_calls?: ChatGptToolCall[]; // Для role='assistant' когда вызывает tools
}

export interface ChatGptToolCall {
	id: string;
	type: 'function';
	function: {
		name: string;
		arguments: string; // JSON string с аргументами
	};
}

export interface ChatGptTool {
	type: 'function';
	function: {
		name: string;
		description: string;
		parameters: {
			type: 'object';
			properties: Record<string, any>;
			required?: string[];
		};
	};
}

export interface ChatGptResponse {
	choices: Array<{
		message: {
			content: string | null;
			role: string;
			tool_calls?: ChatGptToolCall[];
		};
		finish_reason: string;
	}>;
}

export interface ChatGptRequest {
	model: string;
	messages: ChatGptMessage[];
	response_format?: { type: 'json_object' };
	temperature?: number;
	max_tokens?: number;
	tools?: ChatGptTool[]; // Для function calling
	tool_choice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
	reasoning?: {
		effort: 'none' | 'low' | 'medium' | 'high';
	};
	verbosity?: 'low' | 'medium' | 'high';
}

export type ChatGptServiceOptions = Partial<ChatGptRequest>;

export interface ChatGpt5Request {
	model: 'gpt-5' | 'gpt-5.1' | 'gpt-5.1-mini' | 'gpt-5.1-nano';
	messages: ChatGptMessage[];
	response_format?: { type: 'json_object' };
	max_completion_tokens?: number; // Для GPT-5 используется max_completion_tokens вместо max_tokens
	temperature?: number; // GPT-5 не поддерживает temperature (только значение по умолчанию 1), но оставляем для совместимости
}
