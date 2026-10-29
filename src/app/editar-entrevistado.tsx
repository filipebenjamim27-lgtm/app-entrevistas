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

import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

type Entrevistado = {
  id: number;
  nome: string;
  comunidade: string | null;
  data_nascimento: string | null;
  observacoes: string | null;
};

export default function EditarEntrevistado() {
  const router = useRouter();
  const db = useSQLiteContext();

  const params = useLocalSearchParams<{
    id?: string;
  }>();

  const id = params.id ? Number(params.id) : null;

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState('');
  const [comunidade, setComunidade] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const carregarEntrevistado = useCallback(async () => {
    if (!id) {
      Alert.alert(
        'Erro',
        'Entrevistado não informado.'
      );

      router.back();
      return;
    }

    try {
      setCarregando(true);

      const entrevistado =
        await db.getFirstAsync<Entrevistado>(
          `
          SELECT
            id,
            nome,
            comunidade,
            data_nascimento,
            observacoes
          FROM entrevistados
          WHERE id = ?
          `,
          id
        );

      if (!entrevistado) {
        Alert.alert(
          'Erro',
          'Entrevistado não encontrado.'
        );

        router.back();
        return;
      }

      setNome(entrevistado.nome);
      setComunidade(
        entrevistado.comunidade ?? ''
      );
      setDataNascimento(
        entrevistado.data_nascimento ?? ''
      );
      setObservacoes(
        entrevistado.observacoes ?? ''
      );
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
  }, [db, id, router]);

  useFocusEffect(
    useCallback(() => {
      carregarEntrevistado();
    }, [carregarEntrevistado])
  );

  async function salvar() {
    if (!id) {
      return;
    }

    if (!nome.trim()) {
      Alert.alert(
        'Atenção',
        'Digite o nome do entrevistado.'
      );
      return;
    }

    try {
      setSalvando(true);

      const agora =
        new Date().toISOString();

      await db.runAsync(
        `
        UPDATE entrevistados
        SET
          nome = ?,
          comunidade = ?,
          data_nascimento = ?,
          observacoes = ?,
          atualizado_em = ?,
          sync_status = ?
        WHERE id = ?
        `,
        nome.trim(),
        comunidade.trim() || null,
        dataNascimento.trim() || null,
        observacoes.trim() || null,
        agora,
        'pendente',
        id
      );

      /**
       * Remove uma eventual operação antiga
       * de inserção/atualização desse registro.
       *
       * Depois criamos uma única operação
       * de atualização.
       */
      await db.runAsync(
        `
        DELETE FROM fila_sincronizacao
        WHERE tabela = ?
          AND registro_id = ?
          AND operacao IN (?, ?)
        `,
        'entrevistados',
        id,
        'inserir',
        'atualizar'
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
        'entrevistados',
        id,
        'atualizar',
        agora
      );

      Alert.alert(
        'Salvo',
        'Os dados foram atualizados. A alteração será sincronizada quando houver conexão.'
      );

      router.back();
    } catch (error) {
      console.error(
        'Erro ao atualizar entrevistado:',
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
          Carregando dados...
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
        Editar entrevistado
      </Text>

      <Text style={styles.label}>
        Nome
      </Text>

      <TextInput
        style={styles.input}
        value={nome}
        onChangeText={setNome}
        placeholder="Nome completo"
        editable={!salvando}
      />

      <Text style={styles.label}>
        Comunidade
      </Text>

      <TextInput
        style={styles.input}
        value={comunidade}
        onChangeText={setComunidade}
        placeholder="Comunidade"
        editable={!salvando}
      />

      <Text style={styles.label}>
        Data de nascimento
      </Text>

      <TextInput
        style={styles.input}
        value={dataNascimento}
        onChangeText={setDataNascimento}
        placeholder="Ex.: 15/03/1970"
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
        numberOfLines={5}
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