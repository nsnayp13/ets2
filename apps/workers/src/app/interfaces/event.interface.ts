export enum EventSubject {
	Call = 'call',
	Account = 'account',
	Hit = 'hit',
	Order = 'order',
}

export interface EventInterface {
	type: string;
	domain: EventSubject;
	payload: Record<string, any>;
}
