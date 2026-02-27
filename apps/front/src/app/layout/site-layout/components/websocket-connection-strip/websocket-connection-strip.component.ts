import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WebSocketControllerService } from '../../../../core/services/websocket-controller.service';
import { Subscription } from 'rxjs';

export type StripState = 'lost' | 'restored' | null;

/**
 * Красная полоса внизу экрана при потере WebSocket-соединения.
 * При восстановлении — зелёная полоса «Соединение восстановлено» на 3 сек.
 */
@Component({
	selector: 'ets-websocket-connection-strip',
	standalone: true,
	imports: [CommonModule],
	template: `
		@if (state(); as s) {
			<div
				class="fixed bottom-0 left-0 right-0 z-50 px-4 py-2 text-center text-sm font-medium text-white"
				[class.bg-red-600]="s === 'lost'"
				[class.bg-green-600]="s === 'restored'"
			>
				{{
					s === 'lost'
						? 'Соединение потеряно. Идёт переподключение...'
						: 'Соединение восстановлено'
				}}
			</div>
		}
	`,
})
export class WebsocketConnectionStripComponent implements OnInit, OnDestroy {
	private readonly wsController = inject(WebSocketControllerService);
	private lostSub: Subscription | null = null;
	private restoredSub: Subscription | null = null;
	private restoredTimeout: ReturnType<typeof setTimeout> | null = null;

	readonly state = signal<StripState>(null);

	ngOnInit(): void {
		this.lostSub = this.wsController.onConnectionLost.subscribe(() => {
			this.state.set('lost');
		});

		this.restoredSub = this.wsController.onReconnected.subscribe(() => {
			this.state.set('restored');
			if (this.restoredTimeout) clearTimeout(this.restoredTimeout);
			this.restoredTimeout = setTimeout(() => {
				this.state.set(null);
				this.restoredTimeout = null;
			}, 3000);
		});
	}

	ngOnDestroy(): void {
		this.lostSub?.unsubscribe();
		this.restoredSub?.unsubscribe();
		if (this.restoredTimeout) clearTimeout(this.restoredTimeout);
	}
}
