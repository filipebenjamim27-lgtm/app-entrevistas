import { useCallback, useState } from 'react';

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { sincronizarEntrevistados } from '@/../services/syncService';

type ItemFila = {
  id: number;
  tabela: string;
  registro_id: number;
  operacao: string;
  criado_em: string;
  tentativas: number;
  ultimo_erro: string | null;
};

export default function SincronizacaoScreen() {
  const db = useSQLiteContext();

  const [itens, setItens] = useState<ItemFila[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);

  const carregarFila = useCallback(async () => {
    try {
      setCarregando(true);

      const resultado =
        await db.getAllAsync<ItemFila>(
          `
          SELECT
            id,
            tabela,
            registro_id,
            operacao,
            criado_em,
            tentativas,
            ultimo_erro
          FROM fila_sincronizacao
          ORDER BY id ASC
          `
        );

      setItens(resultado);
    } catch (error) {
      console.error(
        'Erro ao carregar fila:',
        error
      );
    } finally {
      setCarregando(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      carregarFila();
    }, [carregarFila])
  );

  async function executarSincronizacao() {
    try {
      setSincronizando(true);

      const quantidade =
        await sincronizarEntrevistados(db);

      await carregarFila();

      Alert.alert(
        'Sincronização concluída',
        quantidade === 0
          ? 'Nenhum entrevistado estava aguardando sincronização.'
          : `${quantidade} entrevistado(s) sincronizado(s) com sucesso.`
      );
    } catch (error) {
      console.error(
        'Erro na sincronização:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível concluir a sincronização.'
      );
    } finally {
      setSincronizando(false);
    }
  }

  function nomeTabela(tabela: string) {
    switch (tabela) {
      case 'entrevistados':
        return 'Entrevistado';

      case 'entrevistas':
        return 'Entrevista';

      case 'localizacoes':
        return 'Localização GPS';

      default:
        return tabela;
    }
  }

  function nomeOperacao(operacao: string) {
    switch (operacao) {
      case 'inserir':
        return 'Novo registro';

      case 'atualizar':
        return 'Atualização';

      case 'excluir':
        return 'Exclusão';

      default:
        return operacao;
    }
  }

  function formatarData(data: string) {
    try {
      return new Date(data).toLocaleString('pt-BR');
    } catch {
      return data;
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            Sincronização
          </Text>

          <Text style={styles.subtitle}>
            Registros aguardando envio
          </Text>
        </View>

        <Pressable
          style={styles.refreshButton}
          onPress={carregarFila}
          disabled={carregando}
        >
          <Text style={styles.refreshText}>
            Atualizar
          </Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryNumber}>
          {itens.length}
        </Text>

        <Text style={styles.summaryLabel}>
          {itens.length === 1
            ? 'registro pendente'
            : 'registros pendentes'}
        </Text>
      </View>

      <Pressable
        style={[
          styles.syncButton,
          sincronizando && styles.disabledButton,
        ]}
        onPress={executarSincronizacao}
        disabled={sincronizando}
      >
        {sincronizando ? (
          <View style={styles.syncLoading}>
            <ActivityIndicator color="#ffffff" />

            <Text style={styles.syncButtonText}>
              Sincronizando...
            </Text>
          </View>
        ) : (
          <Text style={styles.syncButtonText}>
            Sincronizar agora
          </Text>
        )}
      </Pressable>

      {carregando ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" />

          <Text style={styles.loadingText}>
            Carregando fila...
          </Text>
        </View>
      ) : itens.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            Tudo sincronizado
          </Text>

          <Text style={styles.emptyText}>
            Não existem registros aguardando
            sincronização no dispositivo.
          </Text>
        </View>
      ) : (
        <FlatList
          data={itens}
          keyExtractor={(item) =>
            item.id.toString()
          }
          contentContainerStyle={
            styles.listContent
          }
          renderItem={({ item }) => (
            <View style={styles.item}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemTitle}>
                  {nomeTabela(item.tabela)}
                </Text>

                <View style={styles.status}>
                  <Text style={styles.statusText}>
                    Pendente
                  </Text>
                </View>
              </View>

              <Text style={styles.itemInfo}>
                Registro #{item.registro_id}
              </Text>

              <Text style={styles.itemInfo}>
                Operação:{' '}
                {nomeOperacao(item.operacao)}
              </Text>

              <Text style={styles.itemInfo}>
                Criado em:{' '}
                {formatarData(item.criado_em)}
              </Text>

              {item.tentativas > 0 && (
                <Text style={styles.itemInfo}>
                  Tentativas: {item.tentativas}
                </Text>
              )}

              {item.ultimo_erro && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorTitle}>
                    Último erro
                  </Text>

                  <Text style={styles.errorText}>
                    {item.ultimo_erro}
                  </Text>
                </View>
              )}
            </View>
          )}
        />
      )}

      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backButtonText}>
          Voltar
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6f8',
    padding: 20,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
  },

  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },

  refreshButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d5d5d5',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginLeft: 10,
  },

  refreshText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },

  summaryCard: {
    backgroundColor: '#1f6f54',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
  },

  summaryNumber: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: 'bold',
  },

  summaryLabel: {
    color: '#ffffff',
    fontSize: 15,
    marginTop: 4,
  },

  syncButton: {
    backgroundColor: '#245c8a',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },

  syncButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  syncLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 12,
    color: '#666',
  },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  emptyText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },

  listContent: {
    paddingBottom: 20,
  },

  item: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },

  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  itemTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  status: {
    backgroundColor: '#fff3cd',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 6,
  },

  statusText: {
    color: '#856404',
    fontSize: 12,
    fontWeight: 'bold',
  },

  itemInfo: {
    fontSize: 14,
    color: '#555',
    marginBottom: 5,
  },

  errorBox: {
    backgroundColor: '#fce8e6',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
  },

  errorTitle: {
    color: '#a33',
    fontWeight: 'bold',
    marginBottom: 4,
  },

  errorText: {
    color: '#a33',
    fontSize: 13,
  },

  backButton: {
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 5,
  },

  backButtonText: {
    color: '#555',
    fontSize: 16,
    fontWeight: 'bold',
  },
});