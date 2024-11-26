import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserExtComponent } from './user-ext.component';

describe('UserExtComponent', () => {
  let component: UserExtComponent;
  let fixture: ComponentFixture<UserExtComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserExtComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UserExtComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
