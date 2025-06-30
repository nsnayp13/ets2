import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class WebsocketService {
	private socket: Socket;

	constructor() {
		this.socket = io('http://localhost:3000'); // Подключение

		this.socket.on('connect', () => {
			// console.log('🔌 Подключен к серверу');
			this.socket.emit('message', 'Тест подключения к серверу!');
		});
	}

	sendMessage(msg: string) {
		this.socket.emit('message', msg); // вызов NestJS
	}

	// Слушаем ответ от сервера
	onMessage(): Observable<string[]> {
		return new Observable(observer => {
			this.socket.on('message', (data: string[]) => {
				// console.log('message io', data);
				observer.next(data);
			});
		});
	}
}
