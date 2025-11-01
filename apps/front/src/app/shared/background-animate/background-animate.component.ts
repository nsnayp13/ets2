import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Snowflake {
	left: number;
	delay: number;
	duration: number;
}

interface RainDrop {
	left: number;
	delay: number;
	duration: number;
	length: number;
}

@Component({
	selector: 'ets-background-animate',
	imports: [CommonModule],
	templateUrl: './background-animate.component.html',
	styleUrl: './background-animate.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class BackgroundAnimateComponent implements OnInit {
	@Input() weather: 'snow' | 'rain' = 'snow'; // Тип погоды
	@Input() count = 50; // Количество элементов (снежинок/капель)
	@Input() minSpeed = 3; // Минимальная скорость падения (секунды)
	@Input() maxSpeed = 10; // Максимальная скорость падения (секунды)
	@Input() intensity: 'light' | 'medium' | 'heavy' = 'medium'; // Интенсивность осадков

	snowflakes: Snowflake[] = [];
	raindrops: RainDrop[] = [];

	ngOnInit(): void {
		if (this.weather === 'snow') {
			this.generateSnowflakes();
		} else if (this.weather === 'rain') {
			this.generateRaindrops();
		}
	}

	private generateSnowflakes(): void {
		// Определяем количество снежинок в зависимости от интенсивности
		let snowflakeCount = this.count;
		if (this.intensity === 'light') {
			snowflakeCount = Math.floor(this.count * 0.5);
		} else if (this.intensity === 'heavy') {
			snowflakeCount = Math.floor(this.count * 1.5);
		}

		this.snowflakes = Array.from({ length: snowflakeCount }, () => ({
			left: Math.random() * 100,
			delay: Math.random() * 5,
			duration: this.minSpeed + Math.random() * (this.maxSpeed - this.minSpeed),
		}));
	}

	private generateRaindrops(): void {
		// Определяем количество капель в зависимости от интенсивности
		let rainCount = this.count;
		if (this.intensity === 'light') {
			rainCount = Math.floor(this.count * 0.6);
		} else if (this.intensity === 'heavy') {
			rainCount = Math.floor(this.count * 2);
		}

		this.raindrops = Array.from({ length: rainCount }, () => ({
			left: Math.random() * 100,
			delay: Math.random() * 2,
			duration: 0.5 + Math.random() * 1.5, // Дождь падает быстрее (0.5-2 сек)
			length: 10 + Math.random() * 20, // Длина капли (10-30px)
		}));
	}
}
