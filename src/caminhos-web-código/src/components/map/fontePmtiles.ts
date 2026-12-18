/**
 * Leitura dos arquivos .pmtiles do próprio site.
 * Normal: pede só os pedaços necessários (HTTP Range) — rápido em qualquer hospedagem séria.
 * Reserva: se o servidor ignorar o Range e mandar o arquivo inteiro (alguns visualizadores fazem isso),
 * guarda o arquivo uma vez na memória e passa a servir os pedaços daí. O mapa funciona do mesmo jeito.
 */
import { FetchSource, PMTiles, Protocol, type Source } from 'pmtiles';

class FonteFlexivel implements Source {
  private remota: FetchSource;
  private inteiro: Promise<ArrayBuffer> | null = null;
  constructor(private url: string) { this.remota = new FetchSource(url); }
  getKey() { return this.url; }

  private baixarTudo() {
    this.inteiro ??= fetch(this.url, { credentials: 'same-origin' }).then((r) => {
      if (!r.ok) throw new Error(`Mapa indisponível (${r.status})`);
      return r.arrayBuffer();
    });
    return this.inteiro;
  }

  async getBytes(offset: number, length: number, signal?: AbortSignal, etag?: string) {
    if (!this.inteiro) {
      try {
        return await this.remota.getBytes(offset, length, signal, etag);
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') throw e;
        // servidor sem Range: segue com o arquivo inteiro
      }
    }
    const tudo = await this.baixarTudo();
    return { data: tudo.slice(offset, offset + length) };
  }
}

export function registrarMapas(protocolo: Protocol, urls: string[]) {
  for (const u of urls) protocolo.add(new PMTiles(new FonteFlexivel(u)));
}
