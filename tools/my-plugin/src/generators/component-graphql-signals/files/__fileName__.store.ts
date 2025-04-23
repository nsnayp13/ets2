import { Injectable, computed, signal } from '@angular/core';
import { <%= className %>UseCase } from './services/<%= fileName %>.use-case';

@Injectable({ providedIn: 'root' })
export class <%= className %>Store {
private readonly _items = signal<any[]>([]);
private readonly _loading = signal(false);

  readonly items = computed(() => this._items());
  readonly loading = computed(() => this._loading());

  constructor(private readonly useCase: <%= className %>UseCase) {}

  load(): void {
    this._loading.set(true);
    this.useCase.load().subscribe({
      next: (res: any) => {
        this._items.set(res.data.<%= className %>);
        this._loading.set(false);
      },
      error: () => this._loading.set(false)
    });
  }

  add(input: any): void {
    this.useCase.create(input).subscribe({
      next: () => this.load()
    });
  }

  update(id: string, input: any): void {
    this.useCase.update(id, input).subscribe({
      next: () => this.load()
    });
  }

  remove(id: string): void {
    this.useCase.delete(id).subscribe({
      next: () => this.load()
    });
  }
}
