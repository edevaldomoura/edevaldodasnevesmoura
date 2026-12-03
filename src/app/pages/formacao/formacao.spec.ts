import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormacaoComponent } from './formacao';

describe('FormacaoComponent', () => {
  let component: FormacaoComponent;
  let fixture: ComponentFixture<FormacaoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormacaoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FormacaoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renderiza um único h1', () => {
    expect(fixture.nativeElement.querySelectorAll('h1').length).toBe(1);
  });
});
