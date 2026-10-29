import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

type Entrevistado = {
  id: number;
  nome: string;
  comunidade: string | null;
  data_nascimento: string | null;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
  sync_status: string;
};

export default function EntrevistadosScreen() {
  const db = useSQLiteContext();

  const [entrevistados, setEntrevistados] = useState<
    Entrevistado[]
  >([]);

  const [carregando, setCarregando] = useState(true);

  const carregarEntrevistados = useCallback(async () => {
    try {
      setCarregando(true);

      const resultado =
        await db.getAllAsync<Entrevistado>(
          `
          SELECT *
          FROM entrevistados
          ORDER BY id DESC
          `
        );

      setEntrevistados(resultado);
    } catch (error) {
      console.error(
        'Erro ao carregar entrevistados:',
        error
      );
    } finally {
      setCarregando(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      carregarEntrevistados();
    }, [carregarEntrevistados])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            Entrevistados
          </Text>

          <Text style={styles.subtitle}>
            Pessoas cadastradas no sistema
          </Text>
        </View>

        <Pressable
          style={styles.addButton}
          onPress={() =>
            router.push('/novo-entrevistado')
          }
        >
          <Text style={styles.addButtonText}>
            + Novo
          </Text>
        </Pressable>
      </View>

      {carregando ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" />

          <Text style={styles.loadingText}>
            Carregando entrevistados...
          </Text>
        </View>
      ) : entrevistados.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            Nenhum entrevistado
          </Text>

          <Text style={styles.emptyText}>
            Cadastre o primeiro entrevistado usando o
            botão "+ Novo".
          </Text>
        </View>
      ) : (
        <FlatList
          data={entrevistados}
          keyExtractor={(item) =>
            item.id.toString()
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: '/entrevistado',
                  params: {
                    id: item.id.toString(),
                  },
                })
              }
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.nome
                    .charAt(0)
                    .toUpperCase()}
                </Text>
              </View>

              <View style={styles.info}>
                <Text style={styles.nome}>
                  {item.nome}
                </Text>

                <Text style={styles.comunidade}>
                  {item.comunidade
                    ? `Comunidade: ${item.comunidade}`
                    : 'Comunidade não informada'}
                </Text>

                <Text style={styles.status}>
                  {item.sync_status === 'pendente'
                    ? '● Aguardando sincronização'
                    : '● Sincronizado'}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f6f8',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 20,
  },

  headerText: {
    flex: 1,
    marginRight: 10,
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 15,
    color: '#666',
  },

  addButton: {
    backgroundColor: '#1f6f54',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },

  addButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },

  list: {
    paddingBottom: 30,
  },

  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },

  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
  },

  info: {
    flex: 1,
  },

  nome: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },

  comunidade: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },

  status: {
    fontSize: 12,
    color: '#777',
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#666',
  },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  emptyText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
});