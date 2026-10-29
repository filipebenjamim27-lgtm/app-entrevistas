import { useCallback, useState } from 'react';

import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import MapView, {
    Marker,
    Polyline,
    PROVIDER_DEFAULT,
} from 'react-native-maps';

import {
    router,
    useFocusEffect,
    useLocalSearchParams,
} from 'expo-router';

import { useSQLiteContext } from 'expo-sqlite';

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

export default function MapaScreen() {
  const db = useSQLiteContext();

  const { entrevistadoId, entrevistaId } =
    useLocalSearchParams();

  const [localizacoes, setLocalizacoes] =
    useState<Localizacao[]>([]);

  const [carregando, setCarregando] =
    useState(true);

  const [mostrarTrilha, setMostrarTrilha] =
    useState(false);

  const carregarLocalizacoes =
    useCallback(async () => {
      try {
        setCarregando(true);

        let resultado: Localizacao[];

        /*
         * Se recebemos uma entrevista específica,
         * mostramos somente os pontos daquela entrevista.
         */
        if (entrevistaId) {
          resultado =
            await db.getAllAsync<Localizacao>(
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
              WHERE entrevista_id = ?
              ORDER BY registrado_em ASC
              `,
              Number(entrevistaId)
            );
        } else if (entrevistadoId) {
          /*
           * Caso contrário, mostramos todos os pontos
           * do entrevistado.
           */
          resultado =
            await db.getAllAsync<Localizacao>(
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
              WHERE entrevistado_id = ?
              ORDER BY registrado_em ASC
              `,
              Number(entrevistadoId)
            );
        } else {
          /*
           * Se nenhum filtro foi informado,
           * mostramos todos os pontos.
           */
          resultado =
            await db.getAllAsync<Localizacao>(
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
              ORDER BY registrado_em ASC
              `
            );
        }

        setLocalizacoes(resultado);
      } catch (error) {
        console.error(
          'Erro ao carregar localizações:',
          error
        );
      } finally {
        setCarregando(false);
      }
    }, [db, entrevistadoId, entrevistaId]);

  useFocusEffect(
    useCallback(() => {
      carregarLocalizacoes();
    }, [carregarLocalizacoes])
  );

  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />

        <Text style={styles.loadingText}>
          Carregando mapa...
        </Text>
      </View>
    );
  }

  if (localizacoes.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>
          Nenhum ponto GPS
        </Text>

        <Text style={styles.emptyText}>
          Ainda não existe nenhuma localização
          salva para esta seleção.
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => router.back()}
        >
          <Text style={styles.buttonText}>
            Voltar
          </Text>
        </Pressable>
      </View>
    );
  }

  const primeiraLocalizacao =
    localizacoes[0];

  const coordenadas =
    localizacoes.map(localizacao => ({
      latitude: localizacao.latitude,
      longitude: localizacao.longitude,
    }));

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={{
          latitude:
            primeiraLocalizacao.latitude,
          longitude:
            primeiraLocalizacao.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation
        showsMyLocationButton
      >
        {localizacoes.map(
          (localizacao, index) => (
            <Marker
              key={localizacao.id}
              coordinate={{
                latitude:
                  localizacao.latitude,
                longitude:
                  localizacao.longitude,
              }}
              title={`Ponto ${index + 1}`}
              description={
                localizacao.precisao !== null
                  ? `Precisão: ${localizacao.precisao.toFixed(
                      1
                    )} metros`
                  : 'Precisão não informada'
              }
            />
          )
        )}

        {mostrarTrilha &&
        localizacoes.length > 1 ? (
          <Polyline
            coordinates={coordenadas}
            strokeWidth={4}
          />
        ) : null}
      </MapView>

      <View style={styles.info}>
        <Text style={styles.infoTitle}>
          {entrevistaId
            ? `Trilha da entrevista #${entrevistaId}`
            : 'Localizações'}
        </Text>

        <Text style={styles.infoText}>
          {localizacoes.length}{' '}
          {localizacoes.length === 1
            ? 'ponto registrado'
            : 'pontos registrados'}
        </Text>

        <Pressable
          style={styles.trilhaButton}
          onPress={() =>
            setMostrarTrilha(
              !mostrarTrilha
            )
          }
        >
          <Text style={styles.trilhaButtonText}>
            {mostrarTrilha
              ? 'Ocultar trilha'
              : 'Mostrar trilha'}
          </Text>
        </Pressable>
      </View>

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
  },

  map: {
    flex: 1,
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f5f6f8',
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
    padding: 30,
    backgroundColor: '#f5f6f8',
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
    marginBottom: 20,
  },

  button: {
    backgroundColor: '#1f6f54',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 8,
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  info: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 15,
  },

  infoTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 4,
  },

  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },

  trilhaButton: {
    backgroundColor: '#1f6f54',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },

  trilhaButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },

  backButton: {
    position: 'absolute',
    bottom: 25,
    left: 20,
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },

  backButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
});