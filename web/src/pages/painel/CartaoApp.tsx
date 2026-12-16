import { useState } from 'react';
import { CloudDownload, Merge, Smartphone } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { supabaseConfigurado } from '@/config/env';
import { buscarDadosApp, type DadosApp } from '@/services/appCampo';
import { importarDoApp, type ResumoImportacao } from '@/planilha/importarApp';
import type { Acervo } from '@/types/domain';
import { formatarDataHora } from './datas';

interface Props {
  /** Planilha enviada no passo anterior (base da junção). Sem ela, começa uma planilha nova. */
  base: { nome: string; acervo: Acervo } | null;
  vazia: () => Acervo;
  aoJuntar: (acervo: Acervo, resumo: ResumoImportacao) => Promise<void>;
}

/** Passo "Traga os dados do aplicativo": lê o Supabase do app de campo e junta com a planilha. */
export function CartaoApp({ base, vazia, aoJuntar }: Props) {
  const [dados, setDados] = useState<DadosApp | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [juntando, setJuntando] = useState(false);
  const [resumo, setResumo] = useState<ResumoImportacao | null>(null);

  if (!supabaseConfigurado) {
    return (
      <Alert tipo="info">
        O aplicativo de campo ainda não está ligado a este site. Preencha <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> (os mesmos do app) e publique de novo. <Badge tipo="info">configuração</Badge>
      </Alert>
    );
  }

  async function buscar() {
    setBuscando(true); setErro(null); setResumo(null);
    try { setDados(await buscarDadosApp()); } catch (e) { setErro((e as Error).message); } finally { setBuscando(false); }
  }

  async function juntar() {
    if (!dados) return;
    setJuntando(true);
    try {
      const r = importarDoApp(base?.acervo ?? vazia(), dados);
      await aoJuntar(r.acervo, r.resumo);
      setResumo(r.resumo);
    } finally { setJuntando(false); }
  }

  const naPlanilha = new Set((base?.acervo.liderancas ?? []).map((l) => l.id_app).filter((x) => x != null));
  const contar = (lista: { entrevistado_id: number }[], id: number) => lista.filter((x) => x.entrevistado_id === id).length;

  return (
    <>
      <div className="linha">
        <Button variante={dados ? 'secundario' : 'primario'} icone={<CloudDownload size={16} />} carregando={buscando} onClick={buscar}>
          {dados ? 'Buscar de novo' : 'Buscar dados do aplicativo'}
        </Button>
        {dados && <span className="small muted">Atualizado {formatarDataHora(dados.buscadoEm)}</span>}
      </div>
      {erro && <Alert tipo="erro">{erro}</Alert>}

      {dados && (
        <div className="app-dados">
          <div className="app-dados__numeros">
            <span><strong>{dados.entrevistados.length}</strong> pessoas</span>
            <span><strong>{dados.entrevistas.length}</strong> entrevistas</span>
            <span><strong>{dados.localizacoes.length}</strong> pontos GPS</span>
          </div>
          {dados.entrevistados.length > 0 ? (
            <div className="tabela-wrap app-dados__tabela">
              <table className="tabela">
                <thead><tr><th>Nº</th><th>Nome</th><th>Comunidade</th><th>Entrevistas</th><th>Pontos</th><th>Na planilha?</th></tr></thead>
                <tbody>
                  {dados.entrevistados.map((e) => (
                    <tr key={e.id}>
                      <td>{e.id}</td><td>{e.nome}</td><td>{e.comunidade ?? '—'}</td>
                      <td>{contar(dados.entrevistas, e.id)}</td><td>{contar(dados.localizacoes, e.id)}</td>
                      <td>{naPlanilha.has(e.id) ? <Badge tipo="ok">já está</Badge> : <Badge tipo="aviso">nova</Badge>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="small muted">O aplicativo ainda não enviou ninguém. No celular, abra “Sincronização” e toque em sincronizar.</p>}

          <Button variante="primario" icone={<Merge size={16} />} carregando={juntando} disabled={!dados.entrevistados.length} onClick={juntar}>
            {base ? `Juntar com “${base.nome}”` : 'Criar planilha com os dados do app'}
          </Button>
          {!base && <p className="small muted">Dica: se a equipe já tem uma planilha, envie-a no passo 2 antes. Assim nada do que foi escrito se perde.</p>}
        </div>
      )}

      {resumo && (
        <Alert tipo="ok">
          <strong>Pronto.</strong> {resumo.pessoasNovas.length} pessoa(s) nova(s), {resumo.entrevistasNovas} entrevista(s) nova(s), {resumo.entrevistasAtualizadas} atualizada(s), {resumo.pontos} ponto(s) GPS.
          {resumo.pessoasNovas.length > 0 && <> As novas entraram com <strong>“Autoriza publicação?” = Não</strong>: complete a história e confirme o consentimento na planilha.</>}
          {resumo.casasDoGps.length > 0 && <> {resumo.casasDoGps.length} pessoa(s) ganharam a casa no mapa a partir do GPS (mostrada aproximada).</>}
          {resumo.foraDoApp.length > 0 && <> {resumo.foraDoApp.length} pessoa(s) da planilha não estão mais no app ({resumo.foraDoApp.slice(0, 3).join(', ')}…): nada foi apagado.</>}
          {resumo.semPessoa > 0 && <> {resumo.semPessoa} registro(s) sem a pessoa correspondente foram ignorados.</>}
          {' '}A conferência abaixo já mostra a planilha junta; baixe a versão completa para a equipe.
        </Alert>
      )}
      <p className="small muted"><Smartphone size={13} aria-hidden /> O site só <strong>lê</strong> os dados do app. Nada no celular ou no banco é alterado.</p>
    </>
  );
}
