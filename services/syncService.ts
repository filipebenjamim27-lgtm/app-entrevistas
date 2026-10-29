import { supabase } from '@/../lib/supabase';

import type { SQLiteDatabase } from 'expo-sqlite';

type ItemFila = {
  id: number;
  tabela: string;
  registro_id: number;
  operacao: string;
};

type Entrevistado = {
  id: number;
  nome: string;
  comunidade: string | null;
  data_nascimento: string | null;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
};

type Entrevista = {
  id: number;
  entrevistado_id: number;
  data_entrevista: string;
  local_entrevista: string | null;
  observacoes: string | null;
  respostas: string | null;
  criado_em: string;
  atualizado_em: string;
};

type Localizacao = {
  id: number;
  entrevistado_id: number;
  entrevista_id: number | null;
  latitude: number;
  longitude: number;
  precisao: number | null;
  altitude: number | null;
  registrado_em: string;
};

/**
 * Registra uma tentativa que apresentou erro.
 */
async function registrarErro(
  db: SQLiteDatabase,
  itemId: number,
  error: unknown
) {
  await db.runAsync(
    `
    UPDATE fila_sincronizacao
    SET
      tentativas = tentativas + 1,
      ultimo_erro = ?
    WHERE id = ?
    `,
    String(error),
    itemId
  );
}

/**
 * Remove um item da fila.
 */
async function removerDaFila(
  db: SQLiteDatabase,
  itemId: number
) {
  await db.runAsync(
    `
    DELETE FROM fila_sincronizacao
    WHERE id = ?
    `,
    itemId
  );
}

/**
 * Busca um entrevistado no SQLite.
 */
async function buscarEntrevistadoLocal(
  db: SQLiteDatabase,
  id: number
) {
  return await db.getFirstAsync<Entrevistado>(
    `
    SELECT
      id,
      nome,
      comunidade,
      data_nascimento,
      observacoes,
      criado_em,
      atualizado_em
    FROM entrevistados
    WHERE id = ?
    `,
    id
  );
}

/**
 * Garante que um entrevistado exista/esteja atualizado
 * no Supabase.
 *
 * Serve para inserir ou atualizar.
 */
async function garantirEntrevistadoOnline(
  db: SQLiteDatabase,
  entrevistadoId: number
) {
  const entrevistado =
    await buscarEntrevistadoLocal(
      db,
      entrevistadoId
    );

  if (!entrevistado) {
    throw new Error(
      `Entrevistado ${entrevistadoId} não existe no banco local.`
    );
  }

  const { error } = await supabase
    .from('entrevistados')
    .upsert(
      {
        id: entrevistado.id,
        nome: entrevistado.nome,
        comunidade: entrevistado.comunidade,
        data_nascimento:
          entrevistado.data_nascimento,
        observacoes:
          entrevistado.observacoes,
        criado_em:
          entrevistado.criado_em,
        atualizado_em:
          entrevistado.atualizado_em,
      },
      {
        onConflict: 'id',
      }
    );

  if (error) {
    throw error;
  }

  await db.runAsync(
    `
    UPDATE entrevistados
    SET sync_status = ?
    WHERE id = ?
    `,
    'sincronizado',
    entrevistado.id
  );

  return entrevistado;
}

/**
 * Busca uma entrevista no SQLite.
 */
async function buscarEntrevistaLocal(
  db: SQLiteDatabase,
  id: number
) {
  return await db.getFirstAsync<Entrevista>(
    `
    SELECT
      id,
      entrevistado_id,
      data_entrevista,
      local_entrevista,
      observacoes,
      respostas,
      criado_em,
      atualizado_em
    FROM entrevistas
    WHERE id = ?
    `,
    id
  );
}

/**
 * Garante que uma entrevista exista/esteja atualizada
 * no Supabase.
 *
 * Primeiro garante o entrevistado pai.
 */
async function garantirEntrevistaOnline(
  db: SQLiteDatabase,
  entrevistaId: number
) {
  const entrevista =
    await buscarEntrevistaLocal(
      db,
      entrevistaId
    );

  if (!entrevista) {
    throw new Error(
      `Entrevista ${entrevistaId} não existe no banco local.`
    );
  }

  /**
   * Primeiro garante o entrevistado.
   */
  await garantirEntrevistadoOnline(
    db,
    entrevista.entrevistado_id
  );

  /**
   * Depois envia a entrevista.
   */
  const { error } = await supabase
    .from('entrevistas')
    .upsert(
      {
        id: entrevista.id,
        entrevistado_id:
          entrevista.entrevistado_id,
        data_entrevista:
          entrevista.data_entrevista,
        local_entrevista:
          entrevista.local_entrevista,
        observacoes:
          entrevista.observacoes,
        respostas:
          entrevista.respostas,
        criado_em:
          entrevista.criado_em,
        atualizado_em:
          entrevista.atualizado_em,
      },
      {
        onConflict: 'id',
      }
    );

  if (error) {
    throw error;
  }

  await db.runAsync(
    `
    UPDATE entrevistas
    SET sync_status = ?
    WHERE id = ?
    `,
    'sincronizado',
    entrevista.id
  );

  return entrevista;
}

/**
 * Busca uma localização no SQLite.
 */
async function buscarLocalizacaoLocal(
  db: SQLiteDatabase,
  id: number
) {
  return await db.getFirstAsync<Localizacao>(
    `
    SELECT
      id,
      entrevistado_id,
      entrevista_id,
      latitude,
      longitude,
      precisao,
      altitude,
      registrado_em
    FROM localizacoes
    WHERE id = ?
    `,
    id
  );
}

/**
 * Sincroniza um entrevistado.
 *
 * Funciona para:
 * inserir
 * atualizar
 */
async function sincronizarEntrevistado(
  db: SQLiteDatabase,
  item: ItemFila
) {
  try {
    const entrevistado =
      await buscarEntrevistadoLocal(
        db,
        item.registro_id
      );

    /**
     * Se o registro não existe mais localmente,
     * não há nada para inserir/atualizar.
     */
    if (!entrevistado) {
      await removerDaFila(db, item.id);
      return 0;
    }

    await garantirEntrevistadoOnline(
      db,
      entrevistado.id
    );

    await removerDaFila(
      db,
      item.id
    );

    return 1;
  } catch (error) {
    console.error(
      'Erro ao sincronizar entrevistado:',
      error
    );

    await registrarErro(
      db,
      item.id,
      error
    );

    return 0;
  }
}

/**
 * Sincroniza uma entrevista.
 *
 * Funciona para:
 * inserir
 * atualizar
 */
async function sincronizarEntrevista(
  db: SQLiteDatabase,
  item: ItemFila
) {
  try {
    const entrevista =
      await buscarEntrevistaLocal(
        db,
        item.registro_id
      );

    /**
     * Se não existe mais localmente,
     * removemos a tarefa da fila.
     */
    if (!entrevista) {
      await removerDaFila(db, item.id);
      return 0;
    }

    await garantirEntrevistaOnline(
      db,
      entrevista.id
    );

    await removerDaFila(
      db,
      item.id
    );

    return 1;
  } catch (error) {
    console.error(
      'Erro ao sincronizar entrevista:',
      error
    );

    await registrarErro(
      db,
      item.id,
      error
    );

    return 0;
  }
}

/**
 * Sincroniza uma localização.
 *
 * Ordem:
 *
 * 1. entrevistado
 * 2. entrevista
 * 3. localização
 */
async function sincronizarLocalizacao(
  db: SQLiteDatabase,
  item: ItemFila
) {
  try {
    const localizacao =
      await buscarLocalizacaoLocal(
        db,
        item.registro_id
      );

    /**
     * Se a localização foi excluída
     * antes da sincronização, não há
     * nada para inserir/atualizar.
     */
    if (!localizacao) {
      await removerDaFila(db, item.id);
      return 0;
    }

    /**
     * Garante o entrevistado.
     */
    await garantirEntrevistadoOnline(
      db,
      localizacao.entrevistado_id
    );

    /**
     * Garante a entrevista, quando existir.
     */
    if (
      localizacao.entrevista_id !== null
    ) {
      await garantirEntrevistaOnline(
        db,
        localizacao.entrevista_id
      );
    }

    /**
     * Envia a localização.
     */
    const { error } = await supabase
      .from('localizacoes')
      .upsert(
        {
          id: localizacao.id,
          entrevistado_id:
            localizacao.entrevistado_id,
          entrevista_id:
            localizacao.entrevista_id,
          latitude:
            localizacao.latitude,
          longitude:
            localizacao.longitude,
          precisao:
            localizacao.precisao,
          altitude:
            localizacao.altitude,
          registrado_em:
            localizacao.registrado_em,
        },
        {
          onConflict: 'id',
        }
      );

    if (error) {
      throw error;
    }

    await db.runAsync(
      `
      UPDATE localizacoes
      SET sync_status = ?
      WHERE id = ?
      `,
      'sincronizado',
      localizacao.id
    );

    await removerDaFila(
      db,
      item.id
    );

    return 1;
  } catch (error) {
    console.error(
      'Erro ao sincronizar localizacao:',
      error
    );

    await registrarErro(
      db,
      item.id,
      error
    );

    return 0;
  }
}

/**
 * Exclui uma localização no Supabase.
 */
async function excluirLocalizacaoOnline(
  db: SQLiteDatabase,
  item: ItemFila
) {
  try {
    const { error } = await supabase
      .from('localizacoes')
      .delete()
      .eq('id', item.registro_id);

    if (error) {
      throw error;
    }

    await removerDaFila(
      db,
      item.id
    );

    return 1;
  } catch (error) {
    console.error(
      'Erro ao excluir localização:',
      error
    );

    await registrarErro(
      db,
      item.id,
      error
    );

    return 0;
  }
}

/**
 * Exclui uma entrevista no Supabase.
 */
async function excluirEntrevistaOnline(
  db: SQLiteDatabase,
  item: ItemFila
) {
  try {
    const { error } = await supabase
      .from('entrevistas')
      .delete()
      .eq('id', item.registro_id);

    if (error) {
      throw error;
    }

    await removerDaFila(
      db,
      item.id
    );

    return 1;
  } catch (error) {
    console.error(
      'Erro ao excluir entrevista:',
      error
    );

    await registrarErro(
      db,
      item.id,
      error
    );

    return 0;
  }
}

/**
 * Exclui um entrevistado no Supabase.
 *
 * As localizações e entrevistas são
 * processadas antes desta função.
 */
async function excluirEntrevistadoOnline(
  db: SQLiteDatabase,
  item: ItemFila
) {
  try {
    const { error } = await supabase
      .from('entrevistados')
      .delete()
      .eq('id', item.registro_id);

    if (error) {
      throw error;
    }

    await removerDaFila(
      db,
      item.id
    );

    return 1;
  } catch (error) {
    console.error(
      'Erro ao excluir entrevistado:',
      error
    );

    await registrarErro(
      db,
      item.id,
      error
    );

    return 0;
  }
}

/**
 * Busca itens da fila de determinada tabela
 * e operação.
 */
async function buscarItensFila(
  db: SQLiteDatabase,
  tabela: string,
  operacao: string
) {
  return await db.getAllAsync<ItemFila>(
    `
    SELECT
      id,
      tabela,
      registro_id,
      operacao
    FROM fila_sincronizacao
    WHERE tabela = ?
      AND operacao = ?
    ORDER BY id ASC
    `,
    tabela,
    operacao
  );
}

/**
 * Processa inserções e atualizações.
 *
 * Ordem:
 *
 * 1. entrevistados
 * 2. entrevistas
 * 3. localizações
 *
 * Isso evita problemas de chave estrangeira.
 */
async function sincronizarInsercoesEAtualizacoes(
  db: SQLiteDatabase
) {
  let total = 0;

  /**
   * ENTREVISTADOS
   */
  const entrevistados =
    await db.getAllAsync<ItemFila>(
      `
      SELECT
        id,
        tabela,
        registro_id,
        operacao
      FROM fila_sincronizacao
      WHERE tabela = ?
        AND operacao IN (?, ?)
      ORDER BY id ASC
      `,
      'entrevistados',
      'inserir',
      'atualizar'
    );

  for (const item of entrevistados) {
    total += await sincronizarEntrevistado(
      db,
      item
    );
  }

  /**
   * ENTREVISTAS
   */
  const entrevistas =
    await db.getAllAsync<ItemFila>(
      `
      SELECT
        id,
        tabela,
        registro_id,
        operacao
      FROM fila_sincronizacao
      WHERE tabela = ?
        AND operacao IN (?, ?)
      ORDER BY id ASC
      `,
      'entrevistas',
      'inserir',
      'atualizar'
    );

  for (const item of entrevistas) {
    total += await sincronizarEntrevista(
      db,
      item
    );
  }

  /**
   * LOCALIZAÇÕES
   */
  const localizacoes =
    await db.getAllAsync<ItemFila>(
      `
      SELECT
        id,
        tabela,
        registro_id,
        operacao
      FROM fila_sincronizacao
      WHERE tabela = ?
        AND operacao IN (?, ?)
      ORDER BY id ASC
      `,
      'localizacoes',
      'inserir',
      'atualizar'
    );

  for (const item of localizacoes) {
    total += await sincronizarLocalizacao(
      db,
      item
    );
  }

  return total;
}

/**
 * Processa exclusões.
 *
 * Ordem:
 *
 * 1. localizações
 * 2. entrevistas
 * 3. entrevistados
 *
 * Isso é necessário por causa das
 * chaves estrangeiras do banco.
 */
async function sincronizarExclusoes(
  db: SQLiteDatabase
) {
  let total = 0;

  /**
   * LOCALIZAÇÕES
   */
  const localizacoes =
    await buscarItensFila(
      db,
      'localizacoes',
      'excluir'
    );

  for (const item of localizacoes) {
    total +=
      await excluirLocalizacaoOnline(
        db,
        item
      );
  }

  /**
   * ENTREVISTAS
   */
  const entrevistas =
    await buscarItensFila(
      db,
      'entrevistas',
      'excluir'
    );

  for (const item of entrevistas) {
    total +=
      await excluirEntrevistaOnline(
        db,
        item
      );
  }

  /**
   * ENTREVISTADOS
   */
  const entrevistados =
    await buscarItensFila(
      db,
      'entrevistados',
      'excluir'
    );

  for (const item of entrevistados) {
    total +=
      await excluirEntrevistadoOnline(
        db,
        item
      );
  }

  return total;
}

/**
 * FUNÇÃO PRINCIPAL
 *
 * A sincronização completa funciona assim:
 *
 * 1. Entrevistados
 * 2. Entrevistas
 * 3. Localizações
 *
 * Depois:
 *
 * 4. Localizações excluídas
 * 5. Entrevistas excluídas
 * 6. Entrevistados excluídos
 *
 * Assim preservamos a ordem das relações
 * entre as tabelas.
 */
export async function sincronizarEntrevistados(
  db: SQLiteDatabase
) {
  let totalSincronizados = 0;

  /**
   * PRIMEIRA ETAPA
   *
   * Inserções e atualizações.
   */
  totalSincronizados +=
    await sincronizarInsercoesEAtualizacoes(
      db
    );

  /**
   * SEGUNDA ETAPA
   *
   * Exclusões.
   */
  totalSincronizados +=
    await sincronizarExclusoes(
      db
    );

  /**
   * TERCEIRA ETAPA
   *
   * Uma segunda tentativa nas inserções
   * e atualizações.
   *
   * Isso ajuda quando algum registro
   * dependia de outro que acabou de
   * ser sincronizado.
   */
  totalSincronizados +=
    await sincronizarInsercoesEAtualizacoes(
      db
    );

  /**
   * QUARTA ETAPA
   *
   * Segunda tentativa das exclusões.
   */
  totalSincronizados +=
    await sincronizarExclusoes(
      db
    );

  return totalSincronizados;
}