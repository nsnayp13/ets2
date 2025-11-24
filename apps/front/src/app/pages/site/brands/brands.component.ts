import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ImgComponent } from '@ui/components/img/img.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ActivatedRoute } from '@angular/router';
import { Brand } from './brands.service';

@Component({
	selector: 'ets-brands',
	standalone: true,
	imports: [CommonModule, CardModule, ImgComponent, HeadlineComponent],
	templateUrl: './brands.component.html',
	styleUrl: './brands.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandsComponent implements OnInit {
	brands: Brand[] = [];
	private route = inject(ActivatedRoute);

	ngOnInit() {
		this.brands = this.route.snapshot.data['brands'];
	}
}
