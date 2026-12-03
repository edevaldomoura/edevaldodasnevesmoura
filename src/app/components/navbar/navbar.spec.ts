import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavbarComponent } from './navbar';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(NavbarComponent);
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

  it('renderiza os cinco links de navegação', () => {
    expect(fixture.nativeElement.querySelectorAll('.navbar-links a').length).toBe(5);
  });

  it('alterna e fecha o menu mobile', () => {
    expect(component.menuAberto()).toBe(false);
    component.alternarMenu();
    expect(component.menuAberto()).toBe(true);
    component.fecharMenu();
    expect(component.menuAberto()).toBe(false);
  });
});
