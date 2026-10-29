import { Link } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function HomeScreen() {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Entrevistas</Text>

      <Text style={styles.subtitle}>
        Sistema de entrevistas de campo
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Entrevistados
        </Text>

        <Text style={styles.cardText}>
          Cadastre e consulte as pessoas entrevistadas.
        </Text>

        <Link href="/entrevistados" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>
              Ver entrevistados
            </Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Sincronização
        </Text>

        <Text style={styles.cardText}>
          Consulte os registros que ainda aguardam
          sincronização com o servidor.
        </Text>

        <Link href="/sincronizacao" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>
              Ver sincronização
            </Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Relatórios
        </Text>

        <Text style={styles.cardText}>
          Consulte os indicadores, gráficos e exporte os dados
          em Excel ou PDF.
        </Text>

        <Link href={"/Relatorios/relatorios" as any} asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>
              Ver relatórios
            </Text>
          </Pressable>
        </Link>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#f5f6f8',
  },

  container: {
    padding: 24,
    paddingTop: 50,
    paddingBottom: 40,
  },

  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },

  card: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  cardText: {
    fontSize: 15,
    color: '#666',
    marginBottom: 16,
    lineHeight: 22,
  },

  button: {
    backgroundColor: '#1f6f54',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});