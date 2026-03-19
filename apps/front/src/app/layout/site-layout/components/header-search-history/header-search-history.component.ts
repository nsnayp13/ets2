import { Component, DestroyRef, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DOCUMENT } from '@angular/common';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, fromEvent } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductHitHistory } from '@common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
import { GET_PRODUCT_HIT_HISTORY } from '../../graphql';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/**
 * Кнопка "История поиска" в header.
 * По клику открывает блок под полем поиска — те же классы и позиция, что у результатов поиска.
 */
@Component({
  selector: 'app-header-search-history',
  standalone: true,
  imports: [CommonModule, ButtonModule, DatePipe],
  template: `
    <button
      pButton
      type="button"
      icon="pi pi-history"
      class="p-button-rounded p-button-text p-button-sm p-button-secondary"
      (click)="toggle()"
      [attr.aria-expanded]="open()"
      aria-label="История поиска"
    ></button>

    @if (open()) {
      <div
        #historyPanel
        class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-100 max-h-80 overflow-y-auto"
      >
        <div class="flex items-center gap-2 px-3 py-2.5 text-sm border-b border-gray-100 font-medium text-gray-700 bg-gray-50/80">
          История поиска
        </div>
        @if (loading()) {
          <div class="p-4 text-center text-gray-500 text-sm">Загрузка...</div>
        } @else if (history().length === 0) {
          <div class="p-4 text-center text-gray-500 text-sm">
            История поиска пуста
          </div>
        } @else {
          @for (item of history(); track item.id) {
            <div
              class="flex items-center gap-2 px-3 py-2.5 text-sm cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-100"
              (click)="onSelectItem(item)"
            >
              <span class="font-semibold text-gray-900 min-w-[60px] shrink-0">{{
                item.brand ?? '—'
              }}</span>
              <span class="text-blue-600 min-w-[80px] shrink-0">{{ item.oem ?? '—' }}</span>
              <span class="text-gray-500 truncate flex-1 min-w-0">{{ item.name ?? '' }}</span>
              <span class="text-gray-400 text-xs whitespace-nowrap shrink-0">{{
                item.dateCreate | date : 'dd.MM.yy HH:mm'
              }}</span>
            </div>
          }
        }
      </div>
    }
  `,
})
export class HeaderSearchHistoryComponent {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('historyPanel', { static: false })
  historyPanel?: ElementRef<HTMLDivElement>;

  readonly history = signal<ProductHitHistory[]>([]);
  readonly loading = signal(false);
  readonly open = signal(false);

  constructor() {
    fromEvent(this.document, 'click')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event: Event) => {
        if (!this.open()) return;

        const target = event.target as Node | null;
        if (!target) return;

        const targetElement = target as HTMLElement;
        // клик по кнопке истории не должен мгновенно закрывать панель
        if (targetElement.closest('button[aria-label="История поиска"]')) {
          return;
        }

        const panelEl = this.historyPanel?.nativeElement;
        if (panelEl && !panelEl.contains(target)) {
          this.open.set(false);
        }
      });
  }

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) this.loadHistory();
  }

  private async loadHistory(): Promise<void> {
    this.loading.set(true);
    this.history.set([]);
    try {
      const result$ = this.apollo
        .watchQuery<{ productHitHistory: ProductHitHistory[] }>({
          query: GET_PRODUCT_HIT_HISTORY,
          fetchPolicy: 'network-only',
        })
        .valueChanges.pipe(
          map((res) => res.data?.productHitHistory ?? [])
        );
      const list = await firstValueFrom(result$);
      this.history.set(list);
    } catch {
      this.history.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  onSelectItem(item: ProductHitHistory): void {
    const brand = (item.brand ?? '').toUpperCase();
    const oem = item.oem ?? '';
    this.open.set(false);
    this.router.navigate(['/layout/offers', brand, oem]);
  }
}
