import { Link, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  G,
  Path,
  Text as SvgText
} from 'react-native-svg';

type Comunidade = {
  comunidade: string;
  quantidade: number;
};

type EntrevistaComunidade = {
  comunidade: string;
  quantidade: number;
};

const larguraTela = Dimensions.get('window').width;

const cores = [
  '#1f6f54',
  '#2563eb',
  '#9333ea',
  '#ea580c',
  '#0891b2',
  '#ca8a04',
  '#dc2626',
  '#4f46e5',
];

export default function RelatoriosScreen() {
  const db = useSQLiteContext();

  const [entrevistados, setEntrevistados] = useState(0);
  const [entrevistas, setEntrevistas] = useState(0);
  const [localizacoes, setLocalizacoes] = useState(0);

  const [comunidades, setComunidades] = useState<Comunidade[]>(
    []
  );

  const [entrevistasPorComunidade, setEntrevistasPorComunidade] =
    useState<EntrevistaComunidade[]>([]);

  const carregarRelatorio = useCallback(async () => {
    try {
      const totalEntrevistados =
        await db.getFirstAsync<{ total: number }>(
          'SELECT COUNT(*) AS total FROM entrevistados'
        );

      const totalEntrevistas =
        await db.getFirstAsync<{ total: number }>(
          'SELECT COUNT(*) AS total FROM entrevistas'
        );

      const totalLocalizacoes =
        await db.getFirstAsync<{ total: number }>(
          'SELECT COUNT(*) AS total FROM localizacoes'
        );

      const dadosComunidades =
        await db.getAllAsync<Comunidade>(`
          SELECT
            COALESCE(
              NULLIF(TRIM(comunidade), ''),
              'Não informado'
            ) AS comunidade,
            COUNT(*) AS quantidade
          FROM entrevistados
          GROUP BY
            COALESCE(
              NULLIF(TRIM(comunidade), ''),
              'Não informado'
            )
          ORDER BY quantidade DESC
        `);

      const dadosEntrevistas =
        await db.getAllAsync<EntrevistaComunidade>(`
          SELECT
            COALESCE(
              NULLIF(TRIM(e.comunidade), ''),
              'Não informado'
            ) AS comunidade,
            COUNT(i.id) AS quantidade
          FROM entrevistados e
          LEFT JOIN entrevistas i
            ON i.entrevistado_id = e.id
          GROUP BY
            COALESCE(
              NULLIF(TRIM(e.comunidade), ''),
              'Não informado'
            )
          ORDER BY quantidade DESC
        `);

      setEntrevistados(totalEntrevistados?.total ?? 0);
      setEntrevistas(totalEntrevistas?.total ?? 0);
      setLocalizacoes(totalLocalizacoes?.total ?? 0);
      setComunidades(dadosComunidades);
      setEntrevistasPorComunidade(dadosEntrevistas);
    } catch (error) {
      console.error(
        'Erro ao carregar relatório:',
        error
      );
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      carregarRelatorio();
    }, [carregarRelatorio])
  );

  const totalComunidades = comunidades.reduce(
    (total, item) => total + item.quantidade,
    0
  );

  const maiorQuantidadeEntrevistas = useMemo(() => {
    if (entrevistasPorComunidade.length === 0) {
      return 1;
    }

    return Math.max(
      ...entrevistasPorComunidade.map(
        (item) => item.quantidade
      )
    );
  }, [entrevistasPorComunidade]);

  function criarArcosPizza() {
    if (totalComunidades === 0) {
      return null;
    }

    const cx = 110;
    const cy = 110;
    const raio = 82;

    let anguloInicial = -Math.PI / 2;

    return comunidades.map((item, index) => {
      const porcentagem =
        item.quantidade / totalComunidades;

      const anguloFinal =
        anguloInicial +
        porcentagem * Math.PI * 2;

      const x1 =
        cx + raio * Math.cos(anguloInicial);

      const y1 =
        cy + raio * Math.sin(anguloInicial);

      const x2 =
        cx + raio * Math.cos(anguloFinal);

      const y2 =
        cy + raio * Math.sin(anguloFinal);

      const arcoGrande =
        porcentagem > 0.5 ? 1 : 0;

      const caminho = `
        M ${cx} ${cy}
        L ${x1} ${y1}
        A ${raio} ${raio}
          0 ${arcoGrande} 1
          ${x2} ${y2}
        Z
      `;

      const resultado = (
        <Path
          key={item.comunidade}
          d={caminho}
          fill={cores[index % cores.length]}
          stroke="#ffffff"
          strokeWidth="2"
        />
      );

      anguloInicial = anguloFinal;

      return resultado;
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          Relatórios
        </Text>

        <Text style={styles.subtitle}>
          Visão geral dos dados coletados em campo
        </Text>
      </View>

      <View style={styles.cards}>
        <View style={styles.indicatorCard}>
          <Text style={styles.indicatorNumber}>
            {entrevistados}
          </Text>

          <Text style={styles.indicatorLabel}>
            Entrevistados
          </Text>
        </View>

        <View style={styles.indicatorCard}>
          <Text style={styles.indicatorNumber}>
            {entrevistas}
          </Text>

          <Text style={styles.indicatorLabel}>
            Entrevistas
          </Text>
        </View>

        <View style={styles.indicatorCard}>
          <Text style={styles.indicatorNumber}>
            {localizacoes}
          </Text>

          <Text style={styles.indicatorLabel}>
            Pontos GPS
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Distribuição dos entrevistados
        </Text>

        <Text style={styles.sectionDescription}>
          Participação de cada comunidade entre os
          entrevistados cadastrados.
        </Text>

        {comunidades.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              Ainda não existem dados para gerar o gráfico.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.pizzaContainer}>
              <Svg
                width={220}
                height={220}
                viewBox="0 0 220 220"
              >
                <G>
                  {criarArcosPizza()}
                </G>

                <Circle
                  cx="110"
                  cy="110"
                  r="45"
                  fill="#ffffff"
                />

                <SvgText
                  x="110"
                  y="106"
                  textAnchor="middle"
                  fontSize="24"
                  fontWeight="bold"
                  fill="#111827"
                >
                  {totalComunidades}
                </SvgText>

                <SvgText
                  x="110"
                  y="126"
                  textAnchor="middle"
                  fontSize="12"
                  fill="#6b7280"
                >
                  pessoas
                </SvgText>
              </Svg>
            </View>

            <View style={styles.legend}>
              {comunidades.map((item, index) => {
                const porcentagem =
                  totalComunidades > 0
                    ? (
                        (item.quantidade /
                          totalComunidades) *
                        100
                      ).toFixed(1)
                    : '0';

                return (
                  <View
                    key={item.comunidade}
                    style={styles.legendItem}
                  >
                    <View
                      style={[
                        styles.legendColor,
                        {
                          backgroundColor:
                            cores[index % cores.length],
                        },
                      ]}
                    />

                    <View style={styles.legendInfo}>
                      <Text
                        style={styles.legendName}
                        numberOfLines={1}
                      >
                        {item.comunidade}
                      </Text>

                      <Text style={styles.legendValue}>
                        {item.quantidade} (
                        {porcentagem}%)
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Entrevistas por comunidade
        </Text>

        <Text style={styles.sectionDescription}>
          Quantidade de entrevistas registradas em
          cada comunidade.
        </Text>

        {entrevistasPorComunidade.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              Ainda não existem entrevistas cadastradas.
            </Text>
          </View>
        ) : (
          <View style={styles.barChart}>
            {entrevistasPorComunidade.map(
              (item, index) => {
                const altura =
                  item.quantidade === 0
                    ? 4
                    : Math.max(
                        10,
                        (item.quantidade /
                          maiorQuantidadeEntrevistas) *
                          170
                      );

                return (
                  <View
                    key={item.comunidade}
                    style={styles.barColumn}
                  >
                    <Text style={styles.barNumber}>
                      {item.quantidade}
                    </Text>

                    <View
                      style={[
                        styles.bar,
                        {
                          height: altura,
                          backgroundColor:
                            cores[index % cores.length],
                        },
                      ]}
                    />

                    <Text
                      style={styles.barLabel}
                      numberOfLines={2}
                    >
                      {item.comunidade}
                    </Text>
                  </View>
                );
              }
            )}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Resumo da coleta
        </Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>
            Comunidades registradas
          </Text>

          <Text style={styles.summaryValue}>
            {comunidades.length}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>
            Entrevistados
          </Text>

          <Text style={styles.summaryValue}>
            {entrevistados}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>
            Entrevistas realizadas
          </Text>

          <Text style={styles.summaryValue}>
            {entrevistas}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>
            Pontos de localização
          </Text>

          <Text style={styles.summaryValue}>
            {localizacoes}
          </Text>
        </View>
      </View>

      <Link href="/Relatorios/exportar" asChild>
        <Pressable style={styles.exportButton}>
          <Text style={styles.exportButtonText}>
            Exportar relatório
          </Text>

          <Text style={styles.exportButtonSubtext}>
            Excel e PDF
          </Text>
        </Pressable>
      </Link>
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
    paddingBottom: 50,
  },

  header: {
    marginBottom: 22,
  },

  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 5,
  },

  subtitle: {
    fontSize: 15,
    color: '#6b7280',
  },

  cards: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },

  indicatorCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 10,
    elevation: 2,
  },

  indicatorNumber: {
    fontSize: 27,
    fontWeight: '800',
    color: '#1f6f54',
    textAlign: 'center',
  },

  indicatorLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 4,
  },

  section: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 18,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 5,
  },

  sectionDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: '#6b7280',
    marginBottom: 18,
  },

  pizzaContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  legend: {
    marginTop: 8,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  legendColor: {
    width: 13,
    height: 13,
    borderRadius: 7,
    marginRight: 10,
  },

  legendInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  legendName: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },

  legendValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6b7280',
  },

  barChart: {
    height: 260,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },

  barColumn: {
    flex: 1,
    height: 240,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 3,
  },

  barNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 5,
  },

  bar: {
    width: '65%',
    minWidth: 18,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },

  barLabel: {
    fontSize: 10,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    minHeight: 28,
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },

  summaryLabel: {
    fontSize: 14,
    color: '#4b5563',
  },

  summaryValue: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1f6f54',
  },

  separator: {
    height: 1,
    backgroundColor: '#eef0f2',
  },

  empty: {
    paddingVertical: 20,
    alignItems: 'center',
  },

  emptyText: {
    color: '#6b7280',
    textAlign: 'center',
  },

  exportButton: {
    backgroundColor: '#1f6f54',
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 2,
  },

  exportButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },

  exportButtonSubtext: {
    color: '#d1d5db',
    fontSize: 12,
    marginTop: 3,
  },
});