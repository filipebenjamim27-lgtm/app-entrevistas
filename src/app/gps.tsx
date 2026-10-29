import {
    ActivityIndicator,
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

export default function GPSScreen() {
  const db = useSQLiteContext();

  const { entrevistadoId, entrevistaId } =
    useLocalSearchParams<{
      entrevistadoId?: string;
      entrevistaId?: string;
    }>();

  const [carregando, setCarregando] = useState(false);

  const [latitude, setLatitude] =
    useState<number | null>(null);

  const [longitude, setLongitude] =
    useState<number | null>(null);

  const [precisao, setPrecisao] =
    useState<number | null>(null);

  const [altitude, setAltitude] =
    useState<number | null>(null);

  async function obterLocalizacao() {
    try {
      setCarregando(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'O aplicativo precisa da permissão de localização para registrar o GPS.'
        );

        return;
      }

      let melhorLocalizacao:
        | Location.LocationObject
        | null = null;

      for (let tentativa = 0; tentativa < 5; tentativa++) {
        try {
          const localizacao =
            await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Highest,
            });

          if (
            !melhorLocalizacao ||
            (localizacao.coords.accuracy ?? Infinity) <
              (melhorLocalizacao.coords.accuracy ?? Infinity)
          ) {
            melhorLocalizacao = localizacao;
          }

          if (
            localizacao.coords.accuracy !== null &&
            localizacao.coords.accuracy <= 20
          ) {
            break;
          }
        } catch (error) {
          console.log(
            `Erro na tentativa ${tentativa + 1}:`,
            error
          );
        }
      }

      if (!melhorLocalizacao) {
        Alert.alert(
          'Erro',
          'Não foi possível obter a localização.'
        );

        return;
      }

      const coords = melhorLocalizacao.coords;

      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
      setPrecisao(coords.accuracy ?? null);
      setAltitude(coords.altitude ?? null);
    } catch (error) {
      console.error(
        'Erro ao obter GPS:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível obter a localização atual.'
      );
    } finally {
      setCarregando(false);
    }
  }

  async function salvarLocalizacao() {
    if (
      latitude === null ||
      longitude === null
    ) {
      Alert.alert(
        'Localização não encontrada',
        'Primeiro obtenha sua localização atual.'
      );

      return;
    }

    if (!entrevistadoId) {
      Alert.alert(
        'Erro',
        'O entrevistado não foi identificado.'
      );

      return;
    }

    try {
      const agora = new Date().toISOString();

      const resultadoInsercao = await db.runAsync(
        `
        INSERT INTO localizacoes (
          entrevistado_id,
          entrevista_id,
          latitude,
          longitude,
          precisao,
          altitude,
          registrado_em,
          sync_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        Number(entrevistadoId),
        entrevistaId
          ? Number(entrevistaId)
          : null,
        latitude,
        longitude,
        precisao,
        altitude,
        agora,
        'pendente'
      );

      const localizacaoId =
        resultadoInsercao.lastInsertRowId;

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
        'localizacoes',
        localizacaoId,
        'inserir',
        agora
      );

      Alert.alert(
        'GPS salvo',
        entrevistaId
          ? 'A localização foi vinculada à entrevista.'
          : 'A localização foi salva para o entrevistado.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error(
        'Erro ao salvar localização:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível salvar a localização.'
      );
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Localização GPS
      </Text>

      <Text style={styles.subtitle}>
        Registre a localização atual do trabalho de campo.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Status da localização
        </Text>

        {carregando ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" />

            <Text style={styles.loadingText}>
              Obtendo localização...
            </Text>
          </View>
        ) : latitude !== null ? (
          <>
            <View style={styles.info}>
              <Text style={styles.label}>
                Latitude
              </Text>

              <Text style={styles.value}>
                {latitude.toFixed(6)}
              </Text>
            </View>

            <View style={styles.info}>
              <Text style={styles.label}>
                Longitude
              </Text>

              <Text style={styles.value}>
                {longitude?.toFixed(6)}
              </Text>
            </View>

            <View style={styles.info}>
              <Text style={styles.label}>
                Precisão
              </Text>

              <Text style={styles.value}>
                {precisao !== null
                  ? `${precisao.toFixed(1)} metros`
                  : 'Não informada'}
              </Text>
            </View>

            <View style={styles.info}>
              <Text style={styles.label}>
                Altitude
              </Text>

              <Text style={styles.value}>
                {altitude !== null
                  ? `${altitude.toFixed(1)} metros`
                  : 'Não informada'}
              </Text>
            </View>

            {precisao !== null && (
              <View style={styles.accuracyBox}>
                <Text style={styles.accuracyText}>
                  {precisao <= 20
                    ? 'Boa precisão para registro de campo.'
                    : precisao <= 50
                    ? 'Precisão razoável. O local pode apresentar alguma diferença.'
                    : 'Precisão baixa. Tente novamente em um local mais aberto.'}
                </Text>
              </View>
            )}
          </>
        ) : (
          <Text style={styles.empty}>
            Nenhuma localização foi obtida ainda.
          </Text>
        )}
      </View>

      <Pressable
        style={[
          styles.primaryButton,
          carregando && styles.disabledButton,
        ]}
        onPress={obterLocalizacao}
        disabled={carregando}
      >
        {carregando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryButtonText}>
            {latitude === null
              ? 'Obter localização'
              : 'Atualizar localização'}
          </Text>
        )}
      </Pressable>

      <Pressable
        style={[
          styles.saveButton,
          latitude === null && styles.disabledButton,
        ]}
        onPress={salvarLocalizacao}
        disabled={latitude === null}
      >
        <Text style={styles.saveButtonText}>
          Salvar localização
        </Text>
      </Pressable>

      <Pressable
        style={styles.cancelButton}
        onPress={() => router.back()}
      >
        <Text style={styles.cancelButtonText}>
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

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },

  info: {
    marginBottom: 16,
  },

  label: {
    fontSize: 13,
    color: '#777',
    marginBottom: 4,
  },

  value: {
    fontSize: 17,
    fontWeight: '600',
  },

  empty: {
    color: '#777',
    fontSize: 15,
  },

  loading: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  loadingText: {
    marginTop: 12,
    color: '#666',
  },

  accuracyBox: {
    backgroundColor: '#f0f2f3',
    padding: 12,
    borderRadius: 8,
    marginTop: 5,
  },

  accuracyText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },

  primaryButton: {
    backgroundColor: '#1f6f54',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },

  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  saveButton: {
    backgroundColor: '#245c8a',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },

  disabledButton: {
    opacity: 0.4,
  },

  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  cancelButton: {
    padding: 15,
    alignItems: 'center',
  },

  cancelButtonText: {
    color: '#555',
    fontSize: 16,
  },
});