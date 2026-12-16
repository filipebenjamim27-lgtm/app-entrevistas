/**
 * "Pré-visualizar no site": guarda a planilha enviada na Área interna NESTE navegador
 * (IndexedDB), para a equipe ver o resultado antes de publicar. Ninguém mais vê.
 */
const BANCO = 'caminhos';
const LOJA = 'previa';
const CHAVE = 'planilha';

export interface Previa { arquivo: ArrayBuffer; nome: string; quando: string }

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => falha(r.error);
  });
}

async function operar<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await abrir();
  return new Promise<T>((ok, falha) => {
    const req = f(db.transaction(LOJA, modo).objectStore(LOJA));
    req.onsuccess = () => ok(req.result as T);
    req.onerror = () => falha(req.error);
  }).finally(() => db.close());
}

export const previa = {
  async obter(): Promise<Previa | null> {
    try { return (await operar<Previa | undefined>('readonly', (s) => s.get(CHAVE))) ?? null; } catch { return null; }
  },
  salvar: (p: Previa) => operar<void>('readwrite', (s) => s.put(p, CHAVE)),
  limpar: () => operar<void>('readwrite', (s) => s.delete(CHAVE)),
};
