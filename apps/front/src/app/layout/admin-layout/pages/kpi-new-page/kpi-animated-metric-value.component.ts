import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Input,
	OnChanges,
	OnDestroy,
	SimpleChanges,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';

const MONEY0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

function formatPercentOneDecimal(n: number): string {
	const rounded = Math.round(n * 10) / 10;
	const s = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
	return `${s}%`;
}

@Component({
	selector: 'ets-kpi-animated-metric-value',
	standalone: true,
	imports: [CommonModule],
	template: '<span class="kpi-new__animated-metric">{{ text }}</span>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiAnimatedMetricValueComponent implements OnChanges, OnDestroy {
	private readonly cdr = inject(ChangeDetectorRef);

	@Input() numeric: number | null | undefined = null;
	@Input() mode: 'money0' | 'percent1' | 'percentFloor' = 'money0';
	/** Смена ключа (например метрика ранжирования) — новая база без анимации от предыдущей метрики. */
	@Input() resetSignal: unknown;

	text = '—';
	private rafId = 0;
	/** Последнее зафиксированное целевое значение (после завершения анимации или без анимации). */
	private settled: number | null = null;

	ngOnChanges(changes: SimpleChanges): void {
		const rs = changes['resetSignal'];
		if (
			rs != null &&
			rs.previousValue !== rs.currentValue &&
			!rs.firstChange
		) {
			this.cancelAnim();
			this.settled = null;
		}
		if (changes['numeric'] || changes['mode'] || changes['resetSignal']) {
			this.applyNumeric(this.numeric);
		}
	}

	ngOnDestroy(): void {
		this.cancelAnim();
	}

	private cancelAnim(): void {
		if (this.rafId !== 0) {
			cancelAnimationFrame(this.rafId);
			this.rafId = 0;
		}
	}

	private format(n: number): string {
		switch (this.mode) {
			case 'percent1':
				return formatPercentOneDecimal(n);
			case 'percentFloor':
				return `${Math.floor(n)}%`;
			case 'money0':
			default:
				return MONEY0.format(n);
		}
	}

	private applyNumeric(raw: number | null | undefined): void {
		this.cancelAnim();
		if (raw == null || !Number.isFinite(Number(raw))) {
			this.settled = null;
			this.text = '—';
			this.cdr.markForCheck();
			return;
		}
		const target = Number(raw);
		if (this.settled == null) {
			this.settled = target;
			this.text = this.format(target);
			this.cdr.markForCheck();
			return;
		}
		if (Math.abs(this.settled - target) < 1e-9) {
			return;
		}
		const from = this.settled;
		const start = performance.now();
		const durationMs = 480;
		const tick = (now: number): void => {
			const t = Math.min(1, (now - start) / durationMs);
			const eased = 1 - (1 - t) ** 3;
			const v = from + (target - from) * eased;
			this.text = this.format(v);
			this.cdr.markForCheck();
			if (t < 1) {
				this.rafId = requestAnimationFrame(tick);
			} else {
				this.rafId = 0;
				this.settled = target;
				this.text = this.format(target);
				this.cdr.markForCheck();
			}
		};
		this.rafId = requestAnimationFrame(tick);
	}
}
