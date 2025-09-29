import { Injectable, signal } from '@angular/core';

export type BasketSyncEvent =
	| { type: 'add'; offerId: number; quantity: number; ts: number }
	| { type: 'remove'; offerId: number; ts: number };

@Injectable({ providedIn: 'root' })
export class BasketSyncService {
	private channel: BroadcastChannel | null = null;

	// Last received (or emitted) event, for reactive listeners
	readonly lastEvent = signal<BasketSyncEvent | null>(null);

	constructor() {
		try {
			if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
				this.channel = new BroadcastChannel('ets-basket-sync');
				this.channel.onmessage = (ev: MessageEvent<BasketSyncEvent>) => {
					if (ev?.data && typeof ev.data === 'object' && ev.data.type) {
						this.lastEvent.set(ev.data);
					}
				};
			}
		} catch {
			// No-op in unsupported environments
			this.channel = null;
		}
	}

	emitAdded(offerId: number, quantity: number): void {
		const event: BasketSyncEvent = { type: 'add', offerId, quantity, ts: Date.now() };
		try {
			if (this.channel) {
				this.channel.postMessage(event);
			} else {
				// Fallback when BroadcastChannel is not available
				this.lastEvent.set(event);
			}
		} catch {
			// As a fallback, at least update local signal
			this.lastEvent.set(event);
		}
	}

	emitRemoved(offerId: number): void {
		const event: BasketSyncEvent = { type: 'remove', offerId, ts: Date.now() };
		try {
			if (this.channel) {
				this.channel.postMessage(event);
			} else {
				this.lastEvent.set(event);
			}
		} catch {
			this.lastEvent.set(event);
		}
	}
}
