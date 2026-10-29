import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import {
    useFocusEffect,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';

import { useCallback, useState } from 'react';

import { useSQLiteContext } from 'expo-sqlite';

type Entrevistado = {
  id: number;
  nome: string;
  comunidade: string | null;
  data_nascimento: string | null;
  observacoes: string | null;
  sync_status: string;
};

type Entrevista = {
  id: number;
  entrevistado_id: number;
  data_entrevista: string;
  local_entrevista: string | null;
  observacoes: string | null;
  respostas: string | null;
  sync_status: string;
};

type Localizacao = {
  id: number;
  entrevistado_id: number;
  entrevista_id: number | null;
};

export default function EntrevistadoScreen() {
  const router = useRouter();
  const db = useSQLiteContext();

  const params = useLocalSearchParams<{
    id?: string;
  }>();

  const entrevistadoId = params.id
    ? Number(params.id)
    : null;

  const [entrevistado, setEntrevistado] =
    useState<Entrevistado | null>(null);

  const [entrevistas, setEntrevistas] =
    useState<Entrevista[]>([]);

  const [carregando, setCarregando] =
    useState(true);

  const carregarDados = useCallback(
    async () => {
      if (!entrevistadoId) {
        Alert.alert(
          'Erro',
          'Entrevistado não informado.'
        );

        router.back();
        return;
      }

      try {
        setCarregando(true);

        const pessoa =
          await db.getFirstAsync<Entrevistado>(
            `
            SELECT
              id,
              nome,
              comunidade,
              data_nascimento,
              observacoes,
              sync_status
            FROM entrevistados
            WHERE id = ?
            `,
            entrevistadoId
          );

        if (!pessoa) {
          Alert.alert(
            'Erro',
            'Entrevistado não encontrado.'
          );

          router.back();
          return;
        }

        const lista =
          await db.getAllAsync<Entrevista>(
            `
            SELECT
              id,
              entrevistado_id,
              data_entrevista,
              local_entrevista,
              observacoes,
              respostas,
              sync_status
            FROM entrevistas
            WHERE entrevistado_id = ?
            ORDER BY id DESC
            `,
            entrevistadoId
          );

        setEntrevistado(pessoa);
        setEntrevistas(lista);
      } catch (error) {
        console.error(
          'Erro ao carregar entrevistado:',
          error
        );

        Alert.alert(
          'Erro',
          'Não foi possível carregar os dados.'
        );
      } finally {
        setCarregando(false);
      }
    },
    [db, entrevistadoId, router]
  );

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [carregarDados])
  );

  function formatarData(
    data: string
  ) {
    if (!data) {
      return 'Não informada';
    }

    const dataObj =
      new Date(data);

    if (Number.isNaN(
      dataObj.getTime()
    )) {
      return data;
    }

    return dataObj.toLocaleDateString(
      'pt-BR'
    );
  }

  async function editarEntrevistado() {
    if (!entrevistadoId) {
      return;
    }

    router.push({
      pathname: '/editar-entrevistado',
      params: {
        id: String(entrevistadoId),
      },
    });
  }

  async function editarEntrevista(
    entrevistaId: number
  ) {
    router.push({
      pathname: '/editar-entrevista',
      params: {
        id: String(entrevistaId),
      },
    });
  }

  function novaEntrevista() {
    if (!entrevistadoId) {
      return;
    }

    router.push({
      pathname: '/nova-entrevista',
      params: {
        entrevistadoId:
          String(entrevistadoId),
      },
    });
  }

  function registrarGPS(
    entrevistaId?: number
  ) {
    if (!entrevistadoId) {
      return;
    }

    router.push({
      pathname: '/gps',
      params: {
        entrevistadoId:
          String(entrevistadoId),
        ...(entrevistaId
          ? {
              entrevistaId:
                String(entrevistaId),
            }
          : {}),
      },
    });
  }

  function verMapa(
    entrevistaId?: number
  ) {
    if (!entrevistadoId) {
      return;
    }

    router.push({
      pathname: '/mapa',
      params: {
        entrevistadoId:
          String(entrevistadoId),
        ...(entrevistaId
          ? {
              entrevistaId:
                String(entrevistaId),
            }
          : {}),
      },
    });
  }

  /**
   * Coloca uma exclusão na fila.
   *
   * Antes de inserir a exclusão, removemos
   * eventuais operações de inserção/atualização.
   */
  async function adicionarExclusaoNaFila(
    tabela: string,
    registroId: number,
    agora: string
  ) {
    await db.runAsync(
      `
      DELETE FROM fila_sincronizacao
      WHERE tabela = ?
        AND registro_id = ?
        AND operacao IN (?, ?)
      `,
      tabela,
      registroId,
      'inserir',
      'atualizar'
    );

    await db.runAsync(
      `
      DELETE FROM fila_sincronizacao
      WHERE tabela = ?
        AND registro_id = ?
        AND operacao = ?
      `,
      tabela,
      registroId,
      'excluir'
    );

    await db.runAsync(
      `
      INSERT INTO fila_sincronizacao (
        tabela,
        registro_id,
        operacao,
        criado_em
      )
      VALUES (?, ?, ?, ?)
      `,
      tabela,
      registroId,
      'excluir',
      agora
    );
  }

  /**
   * Exclui uma entrevista.
   *
   * Primeiro colocamos as localizações
   * e a entrevista na fila.
   *
   * Só depois apagamos os dados locais.
   */
  function confirmarExclusaoEntrevista(
    entrevistaId: number
  ) {
    Alert.alert(
      'Excluir entrevista',
      'Tem certeza que deseja excluir esta entrevista?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await excluirEntrevista(
              entrevistaId
            );
          },
        },
      ]
    );
  }

  async function excluirEntrevista(
    entrevistaId: number
  ) {
    try {
      const agora =
        new Date().toISOString();

      /**
       * Busca todas as localizações
       * relacionadas à entrevista.
       */
      const localizacoes =
        await db.getAllAsync<Localizacao>(
          `
          SELECT
            id,
            entrevistado_id,
            entrevista_id
          FROM localizacoes
          WHERE entrevista_id = ?
          `,
          entrevistaId
        );

      /**
       * Coloca cada localização na fila
       * de exclusão.
       */
      for (const localizacao of localizacoes) {
        await adicionarExclusaoNaFila(
          'localizacoes',
          localizacao.id,
          agora
        );
      }

      /**
       * Coloca a entrevista na fila.
       */
      await adicionarExclusaoNaFila(
        'entrevistas',
        entrevistaId,
        agora
      );

      /**
       * Agora podemos apagar os dados
       * locais.
       */
      await db.runAsync(
        `
        DELETE FROM localizacoes
        WHERE entrevista_id = ?
        `,
        entrevistaId
      );

      await db.runAsync(
        `
        DELETE FROM entrevistas
        WHERE id = ?
        `,
        entrevistaId
      );

      Alert.alert(
        'Entrevista excluída',
        'A entrevista foi removida deste dispositivo e a exclusão será enviada ao Supabase na próxima sincronização.'
      );

      await carregarDados();
    } catch (error) {
      console.error(
        'Erro ao excluir entrevista:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível excluir a entrevista.'
      );
    }
  }

  /**
   * Confirma exclusão do entrevistado.
   */
  function confirmarExclusaoEntrevistado() {
    Alert.alert(
      'Excluir entrevistado',
      'Tem certeza que deseja excluir este entrevistado e todas as suas entrevistas e localizações?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir tudo',
          style: 'destructive',
          onPress:
            excluirEntrevistado,
        },
      ]
    );
  }

  /**
   * Exclui o entrevistado e todos os
   * registros relacionados.
   *
   * Ordem da fila:
   *
   * 1. localizações
   * 2. entrevistas
   * 3. entrevistado
   */
  async function excluirEntrevistado() {
    if (!entrevistadoId) {
      return;
    }

    try {
      const agora =
        new Date().toISOString();

      /**
       * Busca todas as entrevistas.
       */
      const entrevistasLocais =
        await db.getAllAsync<Entrevista>(
          `
          SELECT
            id,
            entrevistado_id,
            data_entrevista,
            local_entrevista,
            observacoes,
            respostas,
            sync_status
          FROM entrevistas
          WHERE entrevistado_id = ?
          `,
          entrevistadoId
        );

      /**
       * Busca todas as localizações
       * diretamente relacionadas ao entrevistado.
       */
      const localizacoes =
        await db.getAllAsync<Localizacao>(
          `
          SELECT
            id,
            entrevistado_id,
            entrevista_id
          FROM localizacoes
          WHERE entrevistado_id = ?
          `,
          entrevistadoId
        );

      /**
       * 1. Localizações.
       */
      for (const localizacao of localizacoes) {
        await adicionarExclusaoNaFila(
          'localizacoes',
          localizacao.id,
          agora
        );
      }

      /**
       * 2. Entrevistas.
       */
      for (const entrevista of entrevistasLocais) {
        await adicionarExclusaoNaFila(
          'entrevistas',
          entrevista.id,
          agora
        );
      }

      /**
       * 3. Entrevistado.
       */
      await adicionarExclusaoNaFila(
        'entrevistados',
        entrevistadoId,
        agora
      );

      /**
       * Depois que tudo está na fila,
       * podemos remover os dados locais.
       */
      await db.runAsync(
        `
        DELETE FROM localizacoes
        WHERE entrevistado_id = ?
        `,
        entrevistadoId
      );

      await db.runAsync(
        `
        DELETE FROM entrevistas
        WHERE entrevistado_id = ?
        `,
        entrevistadoId
      );

      await db.runAsync(
        `
        DELETE FROM entrevistados
        WHERE id = ?
        `,
        entrevistadoId
      );

      Alert.alert(
        'Entrevistado excluído',
        'O entrevistado e seus dados foram removidos deste dispositivo. A exclusão será enviada ao Supabase na próxima sincronização.',
        [
          {
            text: 'OK',
            onPress: () => {
              router.replace(
                '/entrevistados'
              );
            },
          },
        ]
      );
    } catch (error) {
      console.error(
        'Erro ao excluir entrevistado:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível excluir o entrevistado.'
      );
    }
  }

  if (carregando) {
    return (
      <View style={styles.carregando}>
        <ActivityIndicator size="large" />

        <Text style={styles.textoCarregando}>
          Carregando entrevistado...
        </Text>
      </View>
    );
  }

  if (!entrevistado) {
    return (
      <View style={styles.carregando}>
        <Text>
          Entrevistado não encontrado.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
    >
      <View style={styles.cabecalho}>
        <Text style={styles.nome}>
          {entrevistado.nome}
        </Text>

        <Text style={styles.status}>
          {entrevistado.sync_status ===
          'sincronizado'
            ? 'Sincronizado'
            : 'Pendente de sincronização'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.tituloSecao}>
          Informações
        </Text>

        <Text style={styles.label}>
          Comunidade
        </Text>

        <Text style={styles.valor}>
          {entrevistado.comunidade ||
            'Não informada'}
        </Text>

        <Text style={styles.label}>
          Data de nascimento
        </Text>

        <Text style={styles.valor}>
          {entrevistado.data_nascimento ||
            'Não informada'}
        </Text>

        <Text style={styles.label}>
          Observações
        </Text>

        <Text style={styles.valor}>
          {entrevistado.observacoes ||
            'Nenhuma observação'}
        </Text>
      </View>

      <View style={styles.acoes}>
        <Pressable
          style={styles.botao}
          onPress={editarEntrevistado}
        >
          <Text style={styles.textoBotao}>
            Editar entrevistado
          </Text>
        </Pressable>

        <Pressable
          style={styles.botao}
          onPress={() =>
            registrarGPS()
          }
        >
          <Text style={styles.textoBotao}>
            Registrar GPS
          </Text>
        </Pressable>

        <Pressable
          style={styles.botao}
          onPress={() =>
            verMapa()
          }
        >
          <Text style={styles.textoBotao}>
            Ver trilha
          </Text>
        </Pressable>
      </View>

      <View style={styles.secao}>
        <View style={styles.tituloLinha}>
          <Text style={styles.tituloSecao}>
            Entrevistas
          </Text>

          <Pressable
            style={styles.botaoPequeno}
            onPress={novaEntrevista}
          >
            <Text
              style={styles.textoBotaoPequeno}
            >
              + Nova
            </Text>
          </Pressable>
        </View>

        {entrevistas.length === 0 ? (
          <View style={styles.cardVazio}>
            <Text style={styles.textoVazio}>
              Nenhuma entrevista registrada.
            </Text>
          </View>
        ) : (
          entrevistas.map(
            (entrevista) => (
              <View
                key={entrevista.id}
                style={styles.cardEntrevista}
              >
                <Text
                  style={
                    styles.dataEntrevista
                  }
                >
                  Entrevista em{' '}
                  {formatarData(
                    entrevista.data_entrevista
                  )}
                </Text>

                <Text
                  style={styles.infoEntrevista}
                >
                  Local:{' '}
                  {entrevista.local_entrevista ||
                    'Não informado'}
                </Text>

                <Text
                  style={styles.infoEntrevista}
                  numberOfLines={3}
                >
                  Respostas:{' '}
                  {entrevista.respostas ||
                    'Nenhuma resposta registrada'}
                </Text>

                <View
                  style={styles.acoesEntrevista}
                >
                  <Pressable
                    style={styles.botaoAcao}
                    onPress={() =>
                      editarEntrevista(
                        entrevista.id
                      )
                    }
                  >
                    <Text
                      style={
                        styles.textoBotaoAcao
                      }
                    >
                      Editar
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.botaoAcao}
                    onPress={() =>
                      registrarGPS(
                        entrevista.id
                      )
                    }
                  >
                    <Text
                      style={
                        styles.textoBotaoAcao
                      }
                    >
                      GPS
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.botaoAcao}
                    onPress={() =>
                      verMapa(
                        entrevista.id
                      )
                    }
                  >
                    <Text
                      style={
                        styles.textoBotaoAcao
                      }
                    >
                      Trilha
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.botaoAcao,
                      styles.botaoExcluir,
                    ]}
                    onPress={() =>
                      confirmarExclusaoEntrevista(
                        entrevista.id
                      )
                    }
                  >
                    <Text
                      style={
                        styles.textoBotaoExcluir
                      }
                    >
                      Excluir
                    </Text>
                  </Pressable>
                </View>
              </View>
            )
          )
        )}
      </View>

      <View style={styles.secao}>
        <Text style={styles.tituloSecao}>
          Localização geral
        </Text>

        <Text style={styles.textoAjuda}>
          Você pode registrar pontos GPS deste
          entrevistado mesmo quando estiver
          sem internet.
        </Text>

        <Pressable
          style={styles.botao}
          onPress={() =>
            registrarGPS()
          }
        >
          <Text style={styles.textoBotao}>
            Registrar localização
          </Text>
        </Pressable>

        <Pressable
          style={styles.botaoSecundario}
          onPress={() =>
            verMapa()
          }
        >
          <Text
            style={styles.textoBotaoSecundario}
          >
            Ver mapa e trilha
          </Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.botaoExcluirGrande}
        onPress={
          confirmarExclusaoEntrevistado
        }
      >
        <Text
          style={styles.textoBotaoExcluirGrande}
        >
          Excluir entrevistado
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 50,
  },

  carregando: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  textoCarregando: {
    marginTop: 10,
    fontSize: 16,
  },

  cabecalho: {
    marginBottom: 20,
  },

  nome: {
    fontSize: 28,
    fontWeight: '700',
  },

  status: {
    marginTop: 7,
    fontSize: 14,
    color: '#6b7280',
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },

  tituloSecao: {
    fontSize: 20,
    fontWeight: '700',
  },

  label: {
    marginTop: 16,
    marginBottom: 4,
    fontSize: 13,
    fontWeight: '700',
    color: '#6b7280',
  },

  valor: {
    fontSize: 16,
    lineHeight: 23,
  },

  acoes: {
    gap: 10,
    marginBottom: 25,
  },

  botao: {
    backgroundColor: '#1f6f54',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },

  textoBotao: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },

  secao: {
    marginTop: 10,
    marginBottom: 25,
  },

  tituloLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  botaoPequeno: {
    backgroundColor: '#1f6f54',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },

  textoBotaoPequeno: {
    color: '#fff',
    fontWeight: '700',
  },

  cardVazio: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 16,
    backgroundColor: '#fff',
  },

  textoVazio: {
    color: '#6b7280',
  },

  cardEntrevista: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },

  dataEntrevista: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
  },

  infoEntrevista: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 6,
  },

  acoesEntrevista: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  botaoAcao: {
    backgroundColor: '#1f6f54',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },

  textoBotaoAcao: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  botaoExcluir: {
    backgroundColor: '#b91c1c',
  },

  textoBotaoExcluir: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  textoAjuda: {
    marginTop: 8,
    marginBottom: 14,
    color: '#6b7280',
    lineHeight: 21,
  },

  botaoSecundario: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#1f6f54',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },

  textoBotaoSecundario: {
    fontSize: 15,
    fontWeight: '700',
  },

  botaoExcluirGrande: {
    marginTop: 10,
    backgroundColor: '#b91c1c',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },

  textoBotaoExcluirGrande: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});