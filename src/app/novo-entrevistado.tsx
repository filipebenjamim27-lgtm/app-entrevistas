import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

export default function NovoEntrevistadoScreen() {
  const db = useSQLiteContext();

  const [nome, setNome] = useState('');
  const [comunidade, setComunidade] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [observacoes, setObservacoes] = useState('');

  async function salvarEntrevistado() {
    if (!nome.trim()) {
      Alert.alert(
        'Campo obrigatório',
        'Digite o nome do entrevistado.'
      );
      return;
    }

    try {
      const agora = new Date().toISOString();

      await db.runAsync(
        `
        INSERT INTO entrevistados (
          nome,
          comunidade,
          data_nascimento,
          observacoes,
          criado_em,
          atualizado_em,
          sync_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        nome.trim(),
        comunidade.trim(),
        dataNascimento.trim(),
        observacoes.trim(),
        agora,
        agora,
        'pendente'
      );

      const entrevistado = await db.getFirstAsync<{ id: number }>(
  `
  SELECT id
  FROM entrevistados
  ORDER BY id DESC
  LIMIT 1
  `
);

if (entrevistado) {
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
    entrevistado.id,
    'inserir',
    agora
  );
}

      Alert.alert(
        'Entrevistado salvo',
        'O entrevistado foi salvo no dispositivo.'
      );

      router.back();
    } catch (error) {
      console.error('Erro ao salvar entrevistado:', error);

      Alert.alert(
        'Erro',
        'Não foi possível salvar o entrevistado.'
      );
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Novo entrevistado</Text>

      <Text style={styles.subtitle}>
        Preencha as informações da pessoa entrevistada.
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>Nome completo</Text>

        <TextInput
          style={styles.input}
          placeholder="Digite o nome completo"
          placeholderTextColor="#999"
          value={nome}
          onChangeText={setNome}
        />

        <Text style={styles.label}>Comunidade</Text>

        <TextInput
          style={styles.input}
          placeholder="Digite a comunidade"
          placeholderTextColor="#999"
          value={comunidade}
          onChangeText={setComunidade}
        />

        <Text style={styles.label}>Data de nascimento</Text>

        <TextInput
          style={styles.input}
          placeholder="DD/MM/AAAA"
          placeholderTextColor="#999"
          value={dataNascimento}
          onChangeText={setDataNascimento}
        />

        <Text style={styles.label}>Observações</Text>

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Digite alguma observação"
          placeholderTextColor="#999"
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          value={observacoes}
          onChangeText={setObservacoes}
        />

        <Pressable
          style={styles.saveButton}
          onPress={salvarEntrevistado}
        >
          <Text style={styles.saveButtonText}>
            Salvar entrevistado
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

  textArea: {
    minHeight: 120,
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