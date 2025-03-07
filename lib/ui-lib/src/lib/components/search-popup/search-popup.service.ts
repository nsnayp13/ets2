import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SearchPopupService {
  private items = [
    { id: 1, title: 'Главная страница', url: '/' },
    { id: 2, title: 'Контакты', url: '/contacts' },
    { id: 3, title: 'О нас', url: '/about' },
    { id: 4, title: 'Блог', url: '/blog' },
    { id: 5, title: 'Помощь', url: '/help' },
  ];

  search(query: string) {
    return this.items.filter(item =>
      item.title.toLowerCase().includes(query.toLowerCase())
    );
  }
}
