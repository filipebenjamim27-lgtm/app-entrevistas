import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import {
    useFocusEffect,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';

import { useCallback, useState } from 'react';

import { useSQLiteContext } from 'expo-sqlite';

type Entrevista = {
  id: number;
  entrevistado_id: number;
  data_entrevista: string;
  local_entrevista: string | null;
  observacoes: string | null;
  respostas: string | null;
};

export default function EditarEntrevista() {
  const router = useRouter();
  const db = useSQLiteContext();

  const params = useLocalSearchParams<{
    id?: string;
  }>();

  const id = params.id
    ? Number(params.id)
    : null;

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [local, setLocal] = useState('');
  const [respostas, setRespostas] = useState('');
  const [observacoes, setObservacoes] =
    useState('');

  const carregarEntrevista =
    useCallback(async () => {
      if (!id) {
        Alert.alert(
          'Erro',
          'Entrevista não informada.'
        );

        router.back();
        return;
      }

      try {
        setCarregando(true);

        const entrevista =
          await db.getFirstAsync<Entrevista>(
            `
            SELECT
              id,
              entrevistado_id,
              data_entrevista,
              local_entrevista,
              observacoes,
              respostas
            FROM entrevistas
            WHERE id = ?
            `,
            id
          );

        if (!entrevista) {
          Alert.alert(
            'Erro',
            'Entrevista não encontrada.'
          );

          router.back();
          return;
        }

        setLocal(
          entrevista.local_entrevista ?? ''
        );

        setRespostas(
          entrevista.respostas ?? ''
        );

        setObservacoes(
          entrevista.observacoes ?? ''
        );
      } catch (error) {
        console.error(
          'Erro ao carregar entrevista:',
          error
        );

        Alert.alert(
          'Erro',
          'Não foi possível carregar a entrevista.'
        );
      } finally {
        setCarregando(false);
      }
    }, [db, id, router]);

  useFocusEffect(
    useCallback(() => {
      carregarEntrevista();
    }, [carregarEntrevista])
  );

  async function salvar() {
    if (!id) {
      return;
    }

    try {
      setSalvando(true);

      const agora =
        new Date().toISOString();

      await db.runAsync(
        `
        UPDATE entrevistas
        SET
          local_entrevista = ?,
          respostas = ?,
          observacoes = ?,
          atualizado_em = ?,
          sync_status = ?
        WHERE id = ?
        `,
        local.trim() || null,
        respostas.trim() || null,
        observacoes.trim() || null,
        agora,
        'pendente',
        id
      );

      /**
       * Remove operações antigas de inserção
       * ou atualização desse registro.
       */
      await db.runAsync(
        `
        DELETE FROM fila_sincronizacao
        WHERE tabela = ?
          AND registro_id = ?
          AND operacao IN (?, ?)
        `,
        'entrevistas',
        id,
        'inserir',
        'atualizar'
      );

      /**
       * Adiciona uma nova atualização.
       */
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
        'entrevistas',
        id,
        'atualizar',
        agora
      );

      Alert.alert(
        'Salvo',
        'A entrevista foi atualizada. A alteração será sincronizada quando houver conexão.'
      );

      router.back();
    } catch (error) {
      console.error(
        'Erro ao atualizar entrevista:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível salvar as alterações.'
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <View style={styles.carregando}>
        <ActivityIndicator size="large" />

        <Text style={styles.textoCarregando}>
          Carregando entrevista...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.titulo}>
        Editar entrevista
      </Text>

      <Text style={styles.label}>
        Local da entrevista
      </Text>

      <TextInput
        style={styles.input}
        value={local}
        onChangeText={setLocal}
        placeholder="Local da entrevista"
        editable={!salvando}
      />

      <Text style={styles.label}>
        Respostas
      </Text>

      <TextInput
        style={[
          styles.input,
          styles.textareaGrande,
        ]}
        value={respostas}
        onChangeText={setRespostas}
        placeholder="Digite as respostas da entrevista"
        multiline
        textAlignVertical="top"
        editable={!salvando}
      />

      <Text style={styles.label}>
        Observações
      </Text>

      <TextInput
        style={[
          styles.input,
          styles.textarea,
        ]}
        value={observacoes}
        onChangeText={setObservacoes}
        placeholder="Observações"
        multiline
        textAlignVertical="top"
        editable={!salvando}
      />

      <Pressable
        style={[
          styles.botao,
          salvando && styles.botaoDesabilitado,
        ]}
        onPress={salvar}
        disabled={salvando}
      >
        {salvando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.textoBotao}>
            Salvar alterações
          </Text>
        )}
      </Pressable>

      <Pressable
        style={styles.botaoCancelar}
        onPress={() => router.back()}
        disabled={salvando}
      >
        <Text style={styles.textoCancelar}>
          Cancelar
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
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

  titulo: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 24,
  },

  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 14,
  },

  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },

  textarea: {
    minHeight: 120,
  },

  textareaGrande: {
    minHeight: 220,
  },

  botao: {
    marginTop: 24,
    backgroundColor: '#1f6f54',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },

  botaoDesabilitado: {
    opacity: 0.6,
  },

  textoBotao: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  botaoCancelar: {
    marginTop: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },

  textoCancelar: {
    fontSize: 16,
    fontWeight: '600',
  },
});