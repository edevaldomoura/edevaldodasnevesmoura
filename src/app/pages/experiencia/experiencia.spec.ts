import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ExperienciaComponent } from './experiencia';

describe('ExperienciaComponent', () => {
  let component: ExperienciaComponent;
  let fixture: ComponentFixture<ExperienciaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExperienciaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExperienciaComponent);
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
