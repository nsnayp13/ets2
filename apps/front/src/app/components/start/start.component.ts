import { AfterViewInit, Component, ComponentFactoryResolver, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserExtComponent } from '../user-ext/user-ext.component';

@Component({
  selector: 'app-start',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './start.component.html',
  styleUrl: './start.component.css',
})
export class StartComponent implements AfterViewInit {
  @ViewChild('table', { read: ViewContainerRef }) table!: ViewContainerRef;

  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
  ) {}

  ngAfterViewInit() {
    if (typeof window !== 'undefined') {
      this.loadTableUserExt();
    }
  }

  public loadTableUserExt() {
    const userExtComponent =
      this.componentFactoryResolver.resolveComponentFactory(UserExtComponent);

    this.table?.clear();
    const userExtComponentRef =
      this.table?.createComponent(userExtComponent);

    (<UserExtComponent>(
      userExtComponentRef?.instance
    ))
  }
}
