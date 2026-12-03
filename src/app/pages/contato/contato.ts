import {
  Component,
  ElementRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SeoService } from '../../services/seo.service';

export type StatusEnvioContato = 'idle' | 'enviando' | 'sucesso' | 'erro';
export type CampoContato = 'nome' | 'email' | 'assunto' | 'mensagem' | 'consentimentoLgpd';

@Component({
  selector: 'app-contato',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './contato.html',
  styleUrl: './contato.css',
})
export class ContatoComponent implements OnInit {
  readonly FORM_ENDPOINT: string = 'https://forminit.com/f/y4c2cctpfj0';

  private readonly TAMANHO_MAXIMO_ANEXO = 4 * 1024 * 1024;
  private readonly TIPOS_ANEXO: Readonly<Record<string, readonly string[]>> = {
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.png': ['image/png'],
    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
  };
  private readonly EMAIL_CONTATO = 'wwwconsultorti@gmail.com';

  private readonly seoService = inject(SeoService);
  private readonly fb = inject(FormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly anexoInput = viewChild<ElementRef<HTMLInputElement>>('anexoInput');

  readonly formulario = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    assunto: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(120)]],
    mensagem: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
    consentimentoLgpd: [false, [Validators.requiredTrue]],
    _gotcha: [''],
  });

  readonly arquivoSelecionado = signal<File | null>(null);
  readonly erroArquivo = signal<string | null>(null);
  readonly statusEnvio = signal<StatusEnvioContato>('idle');
  readonly mensagemFeedback = signal('');

  ngOnInit(): void {
    this.seoService.atualizarMetaTags({
      titulo: 'Contato | Edevaldo das Neves Moura - Analista de Sistemas',
      descricao: 'Canais oficiais de contato de Edevaldo das Neves Moura, Analista de Sistemas e Desenvolvedor Full Stack. Conecte-se via e-mail, LinkedIn ou GitHub.',
      rota: '/contato/'
    });
  }

  aoSelecionarArquivo(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const arquivo = input?.files?.[0] ?? null;

    this.erroArquivo.set(null);
    this.arquivoSelecionado.set(null);

    if (!arquivo) {
      return;
    }

    const erro = this.validarArquivo(arquivo);
    if (erro) {
      this.erroArquivo.set(erro);
      if (input && isPlatformBrowser(this.platformId)) {
        input.value = '';
      }
      return;
    }

    this.arquivoSelecionado.set(arquivo);
  }

  removerArquivo(inputEl?: HTMLInputElement): void {
    this.arquivoSelecionado.set(null);
    this.erroArquivo.set(null);

    const input = inputEl ?? this.anexoInput()?.nativeElement;
    if (input && isPlatformBrowser(this.platformId)) {
      input.value = '';
    }
  }

  async enviarFormulario(inputEl?: HTMLInputElement): Promise<void> {
    if (this.statusEnvio() === 'enviando') {
      return;
    }

    this.mensagemFeedback.set('');

    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      this.statusEnvio.set('erro');
      this.mensagemFeedback.set('Revise os campos destacados antes de enviar.');
      return;
    }

    const arquivo = this.arquivoSelecionado();
    if (arquivo) {
      const erro = this.validarArquivo(arquivo);
      if (erro) {
        this.erroArquivo.set(erro);
        this.statusEnvio.set('erro');
        this.mensagemFeedback.set('Corrija o anexo antes de enviar.');
        return;
      }
    }

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.statusEnvio.set('enviando');

    try {
      const resposta = await fetch(this.FORM_ENDPOINT, {
        method: 'POST',
        body: this.montarFormData(),
        headers: { Accept: 'application/json' },
      });

      let corpo: unknown = null;
      try {
        corpo = await resposta.json();
      } catch {
        corpo = null;
      }

      if (!resposta.ok || !this.respostaValida(corpo)) {
        throw new Error('Falha ao enviar a mensagem.');
      }

      this.statusEnvio.set('sucesso');
      this.mensagemFeedback.set(
        'Mensagem enviada com sucesso. Retornarei o contato o mais breve possível.'
      );
      this.formulario.reset();
      this.removerArquivo(inputEl);
    } catch {
      this.statusEnvio.set('erro');
      this.mensagemFeedback.set(
        `Não foi possível enviar a mensagem. Tente novamente ou fale pelo e-mail ${this.EMAIL_CONTATO}.`
      );
    }
  }

  campoInvalido(campo: CampoContato): boolean {
    const controle = this.formulario.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  mensagemErro(campo: CampoContato): string {
    const controle = this.formulario.controls[campo];

    if (!controle.errors) {
      return '';
    }

    if (campo === 'consentimentoLgpd' && controle.hasError('required')) {
      return 'É necessário aceitar o aviso de privacidade.';
    }

    if (controle.hasError('required')) {
      return 'Campo obrigatório.';
    }

    if (controle.hasError('requiredTrue')) {
      return 'É necessário aceitar o aviso de privacidade.';
    }

    if (controle.hasError('email')) {
      return 'Informe um e-mail válido.';
    }

    if (controle.hasError('minlength')) {
      const erro = controle.getError('minlength') as { requiredLength: number };
      return `Mínimo de ${erro.requiredLength} caracteres.`;
    }

    if (controle.hasError('maxlength')) {
      const erro = controle.getError('maxlength') as { requiredLength: number };
      return `Máximo de ${erro.requiredLength} caracteres.`;
    }

    return 'Valor inválido.';
  }

  formatarTamanho(bytes: number): string {
    const formatador = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    const kb = bytes / 1024;
    if (kb < 1024) {
      return `${formatador.format(kb)} KB`;
    }

    return `${formatador.format(kb / 1024)} MB`;
  }

  private validarArquivo(arquivo: File): string | null {
    if (arquivo.size > this.TAMANHO_MAXIMO_ANEXO) {
      return 'O anexo deve ter no máximo 4 MB.';
    }

    const ponto = arquivo.name.lastIndexOf('.');
    const extensao = ponto >= 0 ? arquivo.name.slice(ponto).toLowerCase() : '';
    const tiposPermitidos = this.TIPOS_ANEXO[extensao];

    if (!tiposPermitidos) {
      return 'Formato de anexo não permitido. Envie PDF, DOC, DOCX, PNG, JPG ou JPEG.';
    }

    if (arquivo.type && !tiposPermitidos.includes(arquivo.type)) {
      return 'Formato de anexo não permitido. Envie PDF, DOC, DOCX, PNG, JPG ou JPEG.';
    }

    return null;
  }

  private montarFormData(): FormData {
    const dados = this.formulario.getRawValue();
    const formData = new FormData();

    formData.append('fi-sender-fullName', dados.nome.replace(/[\u2018\u2019]/g, "'"));
    formData.append('fi-sender-email', dados.email);
    formData.append('fi-text-subject', dados.assunto);
    formData.append('fi-text-message', dados.mensagem);
    formData.append('_gotcha', dados._gotcha);

    if (dados.consentimentoLgpd) {
      formData.append('fi-checkbox-consentimentoLgpd', 'yes');
    }

    const arquivo = this.arquivoSelecionado();
    if (arquivo) {
      formData.append('fi-file-attachment', arquivo, arquivo.name);
    }

    return formData;
  }

  private respostaValida(corpo: unknown): boolean {
    if (typeof corpo !== 'object' || corpo === null) {
      return false;
    }

    const dados = corpo as { success?: unknown; submission?: { hashId?: unknown } };
    return dados.success === true && typeof dados.submission?.hashId === 'string';
  }
}
