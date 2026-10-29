import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

export default function NovaEntrevistaScreen() {
  const db = useSQLiteContext();

  const { entrevistadoId } = useLocalSearchParams();

  const [local, setLocal] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [respostas, setRespostas] = useState('');

  async function salvarEntrevista() {
    if (!entrevistadoId) {
      Alert.alert(
        'Erro',
        'Não foi possível identificar o entrevistado.'
      );
      return;
    }

    try {
      const agora = new Date().toISOString();

      await db.runAsync(
        `
        INSERT INTO entrevistas (
          entrevistado_id,
          data_entrevista,
          local_entrevista,
          observacoes,
          respostas,
          criado_em,
          atualizado_em,
          sync_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        Number(entrevistadoId),
        agora,
        local.trim(),
        observacoes.trim(),
        respostas.trim(),
        agora,
        agora,
        'pendente'
      );

      const entrevista = await db.getFirstAsync<{ id: number }>(
  `
  SELECT id
  FROM entrevistas
  WHERE entrevistado_id = ?
  ORDER BY id DESC
  LIMIT 1
  `,
  Number(entrevistadoId)
);

if (entrevista) {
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
    entrevista.id,
    'inserir',
    agora
  );
}

      Alert.alert(
        'Entrevista salva',
        'A entrevista foi salva no dispositivo.'
      );

      router.back();
    } catch (error) {
      console.error(
        'Erro ao salvar entrevista:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível salvar a entrevista.'
      );
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>
        Nova entrevista
      </Text>

      <Text style={styles.subtitle}>
        Registre as informações da entrevista.
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>
          Local da entrevista
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex.: Comunidade São José"
          placeholderTextColor="#999"
          value={local}
          onChangeText={setLocal}
        />

        <Text style={styles.label}>
          Respostas
        </Text>

        <TextInput
          style={[styles.input, styles.largeInput]}
          placeholder="Digite as respostas da entrevista"
          placeholderTextColor="#999"
          multiline
          textAlignVertical="top"
          value={respostas}
          onChangeText={setRespostas}
        />

        <Text style={styles.label}>
          Observações
        </Text>

        <TextInput
          style={[styles.input, styles.largeInput]}
          placeholder="Digite observações sobre a entrevista"
          placeholderTextColor="#999"
          multiline
          textAlignVertical="top"
          value={observacoes}
          onChangeText={setObservacoes}
        />

        <Pressable
          style={styles.saveButton}
          onPress={salvarEntrevista}
        >
          <Text style={styles.saveButtonText}>
            Salvar entrevista
          </Text>
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelButtonText}>
            Cancelar
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6f8',
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 25,
  },

  form: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
  },

  label: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 5,
  },

  input: {
    borderWidth: 1,
    borderColor: '#d5d5d5',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 18,
    backgroundColor: '#fff',
  },

  largeInput: {
    minHeight: 140,
  },

  saveButton: {
    backgroundColor: '#1f6f54',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },

  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  cancelButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 5,
  },

  cancelButtonText: {
    color: '#555',
    fontSize: 16,
  },
});