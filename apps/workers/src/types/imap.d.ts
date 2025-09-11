declare module 'imap' {
	import type { EventEmitter } from 'events';

	interface ImapConfig {
		user: string;
		password: string;
		host: string;
		port: number;
		tls: boolean;
	}

	interface FetchOptions {
		bodies: string | string[];
		markSeen?: boolean;
		uid?: boolean;
	}

	class Imap {
		constructor(config: ImapConfig);
		state: 'disconnected' | 'connected' | string;
		connect(): void;
		end(): void;
		on(event: 'ready' | 'end' | 'error' | 'mail', listener: (...args: any[]) => void): this;
		openBox(
			mailboxName: string,
			readOnly: boolean,
			cb: (err: Error | null, box?: unknown) => void,
		): void;
		search(criteria: any[], cb: (err: Error | null, results?: number[]) => void): void;
		fetch(uids: number[] | string, options: FetchOptions): EventEmitter;
		addFlags(uid: number, flags: string | string[], cb: (err: Error | null) => void): void;
	}

	export default Imap;
}
