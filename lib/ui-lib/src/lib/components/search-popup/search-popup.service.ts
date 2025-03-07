import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SearchPopupService {
  private items = [
    { id: 1, title: 'Главная страница', url: '/' },
    { id: 2, title: 'Клиенты', url: '/admin/clients' },
    { id: 3, title: 'Деловая активность', url: '/admin/clients' },
  ];

  search(query: string) {
    return this.items.filter(item =>
      item.title.toLowerCase().includes(query.toLowerCase())
    );
  }
}
