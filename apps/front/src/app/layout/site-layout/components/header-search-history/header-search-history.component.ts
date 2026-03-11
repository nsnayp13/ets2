import {
  Component,
  ElementRef,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductHitHistory } from '@common/back-gql/graphql';
import { Popover } from 'primeng/popover';
import { ButtonModule } from 'primeng/button';
import { GET_PRODUCT_HIT_HISTORY } from '../../graphql';

/**
 * Кнопка "История поиска" в header.
 * Показывается только для авторизованного пользователя.
 * По клику открывает popover со списком истории поиска; выбор элемента — переход на страницу оффера.
 */
@Component({
  selector: 'app-header-search-history',
  standalone: true,
  imports: [CommonModule, ButtonModule, Popover, DatePipe],
  template: `
    <button
      pButton
      #triggerBtn
      type="button"
      icon="pi pi-history"
      class="p-button-rounded p-button-text p-button-sm  p-button-secondary"
      (click)="togglePopover($event)"
      [attr.aria-expanded]="popoverOpen()"
      aria-label="История поиска"
    ></button>

    <p-popover
      #historyPopover
      [appendTo]="'body'"
      styleClass="header-search-history-popover !w-screen md:!w-auto md:!min-w-[320px] bg-white rounded-lg shadow-lg border border-gray-200 p-0"
      (onShow)="onPopoverShow()"
      (onHide)="onPopoverHide()"
    >
      <div class="p-3 border-b border-gray-100 font-medium text-gray-700">
        История поиска
      </div>
      <div class="max-h-80 overflow-y-auto">
        @if (loading()) {
          <div class="p-4 text-center text-gray-500 text-sm">Загрузка...</div>
        } @else if (history().length === 0) {
          <div class="p-4 text-center text-gray-500 text-sm">
            История поиска пуста
          </div>
        } @else {
          @for (item of history(); track item.id) {
            <div
              class="flex items-center gap-2 px-3 py-2.5 text-sm cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors"
              (click)="onSelectItem(item)"
            >
              <span class="font-semibold text-gray-900 min-w-[60px]">{{
                item.brand ?? '—'
              }}</span>
              <span class="text-blue-600 min-w-[80px]">{{ item.oem ?? '—' }}</span>
              <span class="text-gray-500 truncate flex-1">{{ item.name ?? '' }}</span>
              <span class="text-gray-400 text-xs whitespace-nowrap">{{
                item.dateCreate | date : 'dd.MM.yy HH:mm'
              }}</span>
            </div>
          }
        }
      </div>
    </p-popover>
  `,
})
export class HeaderSearchHistoryComponent {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);

  @ViewChild('historyPopover', { static: false }) popover?: Popover;
  @ViewChild('triggerBtn', { static: false }) triggerBtn?: ElementRef<HTMLButtonElement>;

  readonly history = signal<ProductHitHistory[]>([]);
  readonly loading = signal(false);
  readonly popoverOpen = signal(false);

  togglePopover(event: Event): void {
    if (!this.popover || !this.triggerBtn) return;
    this.popover.target = this.triggerBtn.nativeElement;
    this.popover.toggle(event);
  }

  onPopoverShow(): void {
    this.popoverOpen.set(true);
    this.loadHistory();
  }

  onPopoverHide(): void {
    this.popoverOpen.set(false);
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
    this.popover?.hide();
    this.router.navigate(['/layout/offers', brand, oem]);
  }
}
