import { useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, Eye, FileDown, FileSpreadsheet, LogOut, ShieldCheck, Upload, ExternalLink } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Alert, Badge, Button } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAcervo } from '@/dados/AcervoContext';
import { lerArquivo } from '@/dados/fonte';
import { previa } from '@/dados/previa';
import { acervoPublico } from '@/planilha/publico';
import type { ResultadoLeitura, Nivel } from '@/planilha/ler';
import { baixarBlob } from '@/utils/export/baixar';
import type { Acervo } from '@/types/domain';
import { Relatorio } from './Relatorio';
import { CartaoApp } from './CartaoApp';
import { acervoVazio } from '@/planilha/ler';

interface Enviado { nome: string; arquivo: ArrayBuffer; resultado: ResultadoLeitura }

export function PainelPage() {
  const { usuario, sair } = useAuth();
  const { carga, recarregar } = useAcervo();
  const avisar = useToast();
  const nav = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [enviado, setEnviado] = useState<Enviado | null>(null);
  const [lendo, setLendo] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);

  /** Relatório em PDF — só aqui, depois do login de administrador. Leva só o que é público. */
  async function baixarPdf() {
    const base = enviado ? acervoPublico(enviado.resultado.acervo) : carga?.acervo;
    if (!base) return;
    setGerandoPdf(true);
    try {
      const { baixarRelatorioPdf } = await import('@/utils/export/relatorioPdf');
      await baixarRelatorioPdf(base);
      avisar('Relatório em PDF pronto. Confira seus downloads.');
    } catch (e) {
      avisar(`Não foi possível gerar o PDF: ${e instanceof Error ? e.message : e}`, 'erro');
    } finally {
      setGerandoPdf(false);
    }
  }

  const contagem = (n: Nivel) => enviado?.resultado.problemas.filter((p) => p.nivel === n).length ?? 0;
  const erros = contagem('erro');

  async function receber(f: File | undefined) {
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) { avisar('Envie um arquivo .xlsx (Excel). No Google Planilhas: Arquivo → Fazer download → Microsoft Excel.', 'erro'); return; }
    setLendo(true);
    try {
      const arquivo = await f.arrayBuffer();
      setEnviado({ nome: f.name, arquivo, resultado: await lerArquivo(arquivo) });
    } finally {
      setLendo(false);
    }
  }

  function soltar(e: DragEvent) {
    e.preventDefault();
    setArrastando(false);
    void receber(e.dataTransfer.files[0]);
  }

  /** Planilha junta com o app: vira o "arquivo enviado" (conferido de novo) e é baixada para a equipe. */
  async function juntouApp(acervo: Acervo) {
    const [{ default: ExcelJS }, { gerarPlanilha }] = await Promise.all([import('exceljs'), import('@/planilha/gerar')]);
    const arquivo = (await gerarPlanilha(ExcelJS.Workbook, acervo).xlsx.writeBuffer()) as ArrayBuffer;
    const nome = enviado ? enviado.nome.replace(/(\s*\+\s*app)?\.xlsx$/i, '') + ' + app.xlsx' : 'planilha-com-dados-do-app.xlsx';
    setEnviado({ nome, arquivo, resultado: await lerArquivo(arquivo) });
    baixarBlob(new Blob([arquivo], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nome);
    avisar(`Planilha completa baixada (“${nome}”). Guarde com a equipe.`);
  }

  async function preVisualizar() {
    if (!enviado) return;
    // Guarda no navegador só a versão FILTRADA (a mesma que seria publicada): nada de anotações
    // da equipe, de quem não autorizou ou de casas exatas fica neste computador.
    const [{ default: ExcelJS }, { gerarPlanilha }] = await Promise.all([import('exceljs'), import('@/planilha/gerar')]);
    const arquivo = (await gerarPlanilha(ExcelJS.Workbook, acervoPublico(enviado.resultado.acervo)).xlsx.writeBuffer()) as ArrayBuffer;
    await previa.salvar({ arquivo, nome: enviado.nome, quando: new Date().toISOString() });
    await recarregar();
    nav('/');
    window.scrollTo(0, 0);
  }

  /** Gera a planilha no próprio navegador (modelo em branco, se acervo = null). */
  async function baixarPlanilha(acervo: Acervo | null, nome: string) {
    const [{ default: ExcelJS }, { gerarPlanilha }] = await Promise.all([import('exceljs'), import('@/planilha/gerar')]);
    const buf = await gerarPlanilha(ExcelJS.Workbook, acervo).xlsx.writeBuffer();
    baixarBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nome);
  }

  async function gerarPublicacao() {
    if (!enviado) return;
    setGerando(true);
    try {
      await baixarPlanilha(acervoPublico(enviado.resultado.acervo), 'cartografia.xlsx');
      avisar('Arquivo "cartografia.xlsx" pronto para publicar.');
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="painel">
      <header className="painel-topo">
        <Link to="/" className="site-topo__marca"><Logo tamanho={34} /><span><span className="site-topo__nome">Área da equipe</span><span className="site-topo__sub">Planilha → site</span></span></Link>
        <div className="painel-topo__direita">
          <span className="small muted painel-topo__email">{usuario?.email}</span>
          <Link to="/" className="btn btn--secundario btn--sm"><ExternalLink size={14} /> Ver site</Link>
          <Button tamanho="sm" variante="fantasma" icone={<LogOut size={14} />} onClick={() => void sair()}>Sair</Button>
        </div>
      </header>

      <main className="painel-conteudo">
        <div className="painel-intro">
          <h1>Atualizar o site a partir da planilha</h1>
          <p className="muted">Todo o conteúdo do site vem de uma planilha. Ela pode ser preenchida sem internet, no Excel, LibreOffice ou Google Planilhas. Aqui você confere o arquivo, vê como vai ficar e gera o arquivo para publicar.</p>
          {carga?.origem === 'previa' && (
            <Alert tipo="info">Este navegador está mostrando a pré-visualização de “{carga.nomePrevia}”.{' '}
              <button className="btn btn--sm btn--secundario" onClick={async () => { await previa.limpar(); await recarregar(); avisar('Voltando ao site publicado.', 'info'); }}>Sair da pré-visualização</button>
            </Alert>
          )}
        </div>

        <ol className="passos-painel">
          <li className="card passo">
            <span className="passo__n">1</span>
            <div className="passo__corpo">
              <h2>Baixe a planilha</h2>
              <p className="muted">Comece pelo modelo. A primeira aba (“Comece aqui”) explica tudo. Os cabeçalhos têm dicas e as colunas têm listas para escolher.</p>
              <div className="linha">
                <Button variante="primario" icone={<FileSpreadsheet size={16} />} onClick={() => void baixarPlanilha(null, 'planilha-cartografia.xlsx')}>Modelo em branco</Button>
                <Button icone={<Download size={16} />} disabled={!carga} onClick={() => carga && void baixarPlanilha(carga.acervo, 'cartografia-publicada.xlsx')}>Planilha publicada</Button>
              </div>
              <p className="small muted">Guarde a planilha <strong>completa</strong> com a equipe: o arquivo publicado tem só quem autorizou e as casas com posição aproximada.</p>
            </div>
          </li>

          <li className="card passo">
            <span className="passo__n">2</span>
            <div className="passo__corpo">
              <h2>Envie a planilha preenchida</h2>
              <div className={`soltar ${arrastando ? 'soltar--ativo' : ''}`} onDragOver={(e) => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)} onDrop={soltar}
                onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}>
                <Upload size={26} aria-hidden />
                <strong>{lendo ? 'Conferindo a planilha…' : 'Arraste o arquivo .xlsx aqui ou clique para escolher'}</strong>
                <span className="small muted">O arquivo é lido só neste navegador. Nada é enviado para servidor.</span>
                <input ref={input} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => { void receber(e.target.files?.[0]); e.target.value = ''; }} />
              </div>
              {enviado && <Relatorio nome={enviado.nome} resultado={enviado.resultado} />}
            </div>
          </li>

          <li className="card passo">
            <span className="passo__n">3</span>
            <div className="passo__corpo">
              <h2>Traga os dados do aplicativo <span className="small muted">(opcional)</span></h2>
              <p className="muted">O que os entrevistadores registraram no celular — pessoas, entrevistas e pontos GPS — entra na planilha. Quem chega do app fica <strong>fora do site</strong> até a equipe autorizar.</p>
              <CartaoApp base={enviado ? { nome: enviado.nome, acervo: enviado.resultado.acervo } : null} vazia={acervoVazio} aoJuntar={juntouApp} />
            </div>
          </li>

          <li className={`card passo ${!enviado ? 'passo--bloqueado' : ''}`}>
            <span className="passo__n">4</span>
            <div className="passo__corpo">
              <h2>Confira no site</h2>
              <p className="muted">Veja o site com os dados da planilha antes de publicar. Só você vê, neste navegador.</p>
              {erros > 0 && <Alert tipo="aviso">Há {erros} erro(s). As linhas com erro ficam de fora; corrija na planilha e envie de novo.</Alert>}
              <Button variante="primario" icone={<Eye size={16} />} disabled={!enviado} onClick={preVisualizar}>Pré-visualizar no site</Button>
            </div>
          </li>

          <li className={`card passo ${!enviado ? 'passo--bloqueado' : ''}`}>
            <span className="passo__n">5</span>
            <div className="passo__corpo">
              <h2>Publique</h2>
              <p className="muted">Gere o arquivo de publicação: ele leva só as lideranças com “Autoriza publicação? = Sim” e as casas já com posição protegida.</p>
              <Button variante="primario" icone={<ShieldCheck size={16} />} disabled={!enviado || erros > 0} carregando={gerando} onClick={gerarPublicacao}>Gerar arquivo para publicar</Button>
              <details className="como-publicar">
                <summary>Como colocar no ar</summary>
                <ol>
                  <li><strong>Hospedagem do site:</strong> troque o arquivo <code>dados/cartografia.xlsx</code> pelo arquivo gerado. O site passa a mostrar os dados novos na hora.</li>
                  <li><strong>Google Planilhas:</strong> suba o arquivo gerado no Drive, abra como Planilhas e use <em>Arquivo → Compartilhar → Publicar na Web → Microsoft Excel (.xlsx)</em>. O link vai na configuração <code>VITE_PLANILHA_URL</code> (uma vez só).</li>
                  <li><strong>Automático (futuro):</strong> com um bucket do Supabase Storage, este botão poderá publicar direto. <Badge tipo="info">depende do Benjamim</Badge></li>
                </ol>
              </details>
              {!erros && enviado && <p className="small ok-texto"><CheckCircle2 size={14} aria-hidden /> Planilha sem erros.</p>}
            </div>
          </li>
          <li className="card passo">
            <span className="passo__n">6</span>
            <div className="passo__corpo">
              <h2>Relatório em PDF</h2>
              <p className="muted">Capa, números, gráficos e uma página por liderança. {enviado ? <>Usa a planilha enviada (“{enviado.nome}”).</> : 'Usa os dados que estão no site agora.'} Por segurança, o relatório leva só quem autorizou a publicação e as casas já protegidas.</p>
              <Button variante="primario" icone={<FileDown size={16} />} carregando={gerandoPdf} disabled={!enviado && !carga} onClick={baixarPdf}>
                {gerandoPdf ? 'Preparando o PDF…' : 'Gerar relatório em PDF'}
              </Button>
            </div>
          </li>
        </ol>
      </main>
    </div>
  );
}
