import {
	ConnectedSocket,
	MessageBody,
	SubscribeMessage,
	WebSocketGateway,
} from '@nestjs/websockets';
import { Socket } from 'socket.io-client';

// app.gateway.ts
@WebSocketGateway({
	cors: {
		origin: 'http://localhost:5000',
		credentials: true,
	},
})
export class AppGateway {
	@SubscribeMessage('message')
	handleMessage(@MessageBody() payload: any, @ConnectedSocket() client: Socket) {
		console.log('📥 Получено от клиента:', payload); // Логируем, что пришло от клиента

		const randomData = Array.from({ length: 7 }, () => Math.floor(Math.random() * 100));
		client.emit('message', randomData); // Отправляем обратно на клиент
	}
}
