import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { vi } from 'vitest';
import { ContatoComponent } from './contato';

type ValoresFormulario = {
  nome: string;
  email: string;
  assunto: string;
  mensagem: string;
  consentimentoLgpd: boolean;
  _gotcha: string;
};

const VALORES_VALIDOS: ValoresFormulario = {
  nome: 'Edevaldo das Neves Moura',
  email: 'contato@example.com',
  assunto: 'Oportunidade profissional',
  mensagem: 'Gostaria de conversar sobre uma oportunidade profissional.',
  consentimentoLgpd: true,
  _gotcha: '',
};

function preencherFormularioValido(
  component: ContatoComponent,
  sobreposicoes: Partial<ValoresFormulario> = {},
): void {
  component.formulario.setValue({ ...VALORES_VALIDOS, ...sobreposicoes });
}

const FORMINIT_ENDPOINT = 'https://forminit.com/f/y4c2cctpfj0';

function criarArquivo(nome: string, tipo: string, tamanho = 4): File {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo });
}

function selecionarArquivo(input: HTMLInputElement, arquivo: File): void {
  Object.defineProperty(input, 'files', {
    value: [arquivo],
    configurable: true,
  });
  input.dispatchEvent(new Event('change'));
}

function respostaJson(corpo: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => corpo,
  } as Response;
}

describe('ContatoComponent', () => {
  let component: ContatoComponent;
  let fixture: ComponentFixture<ContatoComponent>;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await TestBed.configureTestingModule({
      imports: [ContatoComponent],
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    }).compileComponents();

    fixture = TestBed.createComponent(ContatoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('cria o componente e renderiza um único h1', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('h1').length).toBe(1);
  });

  it('renderiza card único, pills de contato e upload acessível', () => {
    const elemento: HTMLElement = fixture.nativeElement;
    const card = elemento.querySelector('.contato-card');
    const input = elemento.querySelector('input[type="file"]') as HTMLInputElement;
    const label = input.parentElement as HTMLLabelElement;

    expect(card).not.toBeNull();
    expect(elemento.querySelector('.contato-grid')).toBeNull();
    expect(elemento.querySelectorAll('.canal-pill').length).toBe(3);
    expect(elemento.querySelector('#ajuda-anexo')?.textContent).toContain('4 MB');
    expect(input.classList.contains('sr-only')).toBe(true);
    expect(label.classList.contains('upload-area')).toBe(true);
    expect(label.getAttribute('for')).toBe('contato-anexo');
  });

  it('inicia inválido e exige consentimento LGPD', () => {
    expect(component.formulario.invalid).toBe(true);
    expect(component.formulario.controls.consentimentoLgpd.hasError('required')).toBe(true);
  });

  it('bloqueia envio vazio, marca os campos e não chama fetch', async () => {
    await component.enviarFormulario();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(component.statusEnvio()).toBe('erro');
    expect(component.mensagemFeedback()).toContain('Revise');
    expect(component.formulario.controls.nome.touched).toBe(true);
    expect(component.formulario.controls.consentimentoLgpd.touched).toBe(true);
  });

  it('valida o e-mail', () => {
    const email = component.formulario.controls.email;

    email.setValue('email-invalido');
    expect(email.hasError('email')).toBe(true);

    email.setValue('contato@example.com');
    expect(email.hasError('email')).toBe(false);
  });

  it('rejeita arquivo acima de 4 MB', () => {
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const arquivoGrande = criarArquivo('grande.pdf', 'application/pdf', 4 * 1024 * 1024 + 1);

    selecionarArquivo(input, arquivoGrande);

    expect(component.arquivoSelecionado()).toBeNull();
    expect(component.erroArquivo()).toContain('4 MB');
  });

  it('rejeita extensão não permitida', () => {
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;

    selecionarArquivo(input, criarArquivo('malicioso.exe', 'application/x-msdownload'));

    expect(component.arquivoSelecionado()).toBeNull();
    expect(component.erroArquivo()).toContain('Formato');
  });

  it('rejeita MIME incompatível com a extensão', () => {
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;

    selecionarArquivo(input, criarArquivo('documento.pdf', 'image/png'));

    expect(component.arquivoSelecionado()).toBeNull();
    expect(component.erroArquivo()).toContain('Formato');
  });

  it('aceita PDF válido e envia ao Forminit com os campos fi-*', async () => {
    preencherFormularioValido(component);
    fetchMock.mockResolvedValue(
      respostaJson({ success: true, redirectUrl: '', submission: { hashId: 'teste' } }),
    );

    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    selecionarArquivo(input, criarArquivo('curriculo.pdf', 'application/pdf'));

    await component.enviarFormulario(input);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const formData = init.body as FormData;

    expect(url).toBe(FORMINIT_ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Accept: 'application/json' });
    expect(init.headers).not.toHaveProperty('Content-Type');
    expect(formData.get('fi-sender-fullName')).toBe(VALORES_VALIDOS.nome);
    expect(formData.get('fi-sender-email')).toBe(VALORES_VALIDOS.email);
    expect(formData.get('fi-text-subject')).toBe(VALORES_VALIDOS.assunto);
    expect(formData.get('fi-text-message')).toBe(VALORES_VALIDOS.mensagem);
    expect(formData.get('fi-checkbox-consentimentoLgpd')).toBe('yes');
    expect(formData.get('_gotcha')).toBe('');
    expect((formData.get('fi-file-attachment') as File).name).toBe('curriculo.pdf');

    expect(component.statusEnvio()).toBe('sucesso');
    expect(component.mensagemFeedback()).toContain('sucesso');
    expect(component.formulario.controls.nome.value).toBe('');
    expect(component.arquivoSelecionado()).toBeNull();
  });

  it('envia o honeypot ao Forminit para marcação de spam', async () => {
    preencherFormularioValido(component, { _gotcha: 'bot' });
    fetchMock.mockResolvedValue(
      respostaJson({ success: true, redirectUrl: '', submission: { hashId: 'teste' } }),
    );

    await component.enviarFormulario();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const formData = init.body as FormData;

    expect(formData.get('_gotcha')).toBe('bot');
    expect(component.statusEnvio()).toBe('sucesso');
  });

  it('trata HTTP 200 sem submission.hashId como erro', async () => {
    preencherFormularioValido(component);
    fetchMock.mockResolvedValue(respostaJson({ success: true }));

    await component.enviarFormulario();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(component.statusEnvio()).toBe('erro');
    expect(component.mensagemFeedback()).toContain('Não foi possível');
  });

  it('trata HTTP 500 como erro e preserva os dados', async () => {
    preencherFormularioValido(component);
    fetchMock.mockResolvedValue(respostaJson({ success: false }, 500));

    await component.enviarFormulario();

    expect(component.statusEnvio()).toBe('erro');
    expect(component.mensagemFeedback()).toContain('Não foi possível');
    expect(component.formulario.controls.nome.value).toBe(VALORES_VALIDOS.nome);
  });

  it('trata success:false com HTTP 200 como erro', async () => {
    preencherFormularioValido(component);
    fetchMock.mockResolvedValue(respostaJson({ success: false }));

    await component.enviarFormulario();

    expect(component.statusEnvio()).toBe('erro');
    expect(component.mensagemFeedback()).toContain('Não foi possível');
  });
});
