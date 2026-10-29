import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import * as XLSX from 'xlsx';

export default function Exportar() {
  const db = useSQLiteContext();

  const [gerandoExcel, setGerandoExcel] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);

  async function exportarExcelBruto() {
    if (gerandoExcel) {
      return;
    }

    try {
      setGerandoExcel(true);

      const entrevistados = await db.getAllAsync<{
        id: number;
        nome: string;
        comunidade: string | null;
        data_nascimento: string | null;
        observacoes: string | null;
        criado_em: string;
        atualizado_em: string;
        sync_status: string;
      }>(`
        SELECT
          id,
          nome,
          comunidade,
          data_nascimento,
          observacoes,
          criado_em,
          atualizado_em,
          sync_status
        FROM entrevistados
        ORDER BY id ASC
      `);

      const entrevistas = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
        data_entrevista: string;
        local_entrevista: string | null;
        observacoes: string | null;
        respostas: string | null;
        criado_em: string;
        atualizado_em: string;
        sync_status: string;
      }>(`
        SELECT
          id,
          entrevistado_id,
          data_entrevista,
          local_entrevista,
          observacoes,
          respostas,
          criado_em,
          atualizado_em,
          sync_status
        FROM entrevistas
        ORDER BY id ASC
      `);

      const localizacoes = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
        entrevista_id: number | null;
        latitude: number;
        longitude: number;
        precisao: number | null;
        altitude: number | null;
        registrado_em: string;
        sync_status: string;
      }>(`
        SELECT
          id,
          entrevistado_id,
          entrevista_id,
          latitude,
          longitude,
          precisao,
          altitude,
          registrado_em,
          sync_status
        FROM localizacoes
        ORDER BY id ASC
      `);

      const dadosEntrevistados = entrevistados.map((item) => ({
        ID: item.id,
        Nome: item.nome,
        Comunidade: item.comunidade ?? '',
        'Data de nascimento': item.data_nascimento ?? '',
        Observações: item.observacoes ?? '',
        'Criado em': item.criado_em,
        'Atualizado em': item.atualizado_em,
        'Status de sincronização': item.sync_status,
      }));

      const dadosEntrevistas = entrevistas.map((item) => ({
        ID: item.id,
        'ID do entrevistado': item.entrevistado_id,
        'Data da entrevista': item.data_entrevista,
        'Local da entrevista': item.local_entrevista ?? '',
        Observações: item.observacoes ?? '',
        Respostas: item.respostas ?? '',
        'Criado em': item.criado_em,
        'Atualizado em': item.atualizado_em,
        'Status de sincronização': item.sync_status,
      }));

      const dadosLocalizacoes = localizacoes.map((item) => ({
        ID: item.id,
        'ID do entrevistado': item.entrevistado_id,
        'ID da entrevista': item.entrevista_id ?? '',
        Latitude: item.latitude,
        Longitude: item.longitude,
        'Precisão (m)': item.precisao ?? '',
        'Altitude (m)': item.altitude ?? '',
        'Registrado em': item.registrado_em,
        'Status de sincronização': item.sync_status,
      }));

      const workbook = XLSX.utils.book_new();

      const planilhaEntrevistados =
        XLSX.utils.json_to_sheet(dadosEntrevistados);

      const planilhaEntrevistas =
        XLSX.utils.json_to_sheet(dadosEntrevistas);

      const planilhaLocalizacoes =
        XLSX.utils.json_to_sheet(dadosLocalizacoes);

      planilhaEntrevistados['!cols'] = [
        { wch: 8 },
        { wch: 28 },
        { wch: 22 },
        { wch: 18 },
        { wch: 40 },
        { wch: 25 },
        { wch: 25 },
        { wch: 22 },
      ];

      planilhaEntrevistas['!cols'] = [
        { wch: 8 },
        { wch: 20 },
        { wch: 25 },
        { wch: 25 },
        { wch: 40 },
        { wch: 50 },
        { wch: 25 },
        { wch: 25 },
        { wch: 22 },
      ];

      planilhaLocalizacoes['!cols'] = [
        { wch: 8 },
        { wch: 20 },
        { wch: 20 },
        { wch: 16 },
        { wch: 16 },
        { wch: 18 },
        { wch: 18 },
        { wch: 25 },
        { wch: 22 },
      ];

      XLSX.utils.book_append_sheet(
        workbook,
        planilhaEntrevistados,
        'Entrevistados'
      );

      XLSX.utils.book_append_sheet(
        workbook,
        planilhaEntrevistas,
        'Entrevistas'
      );

      XLSX.utils.book_append_sheet(
        workbook,
        planilhaLocalizacoes,
        'Localizações GPS'
      );

      const excelBase64 = XLSX.write(workbook, {
        type: 'base64',
        bookType: 'xlsx',
      });

      const nomeArquivo =
        `dados_brutos_entrevistas_${new Date()
          .toISOString()
          .slice(0, 10)}.xlsx`;

      const caminhoArquivo =
        `${FileSystem.cacheDirectory}${nomeArquivo}`;

      await FileSystem.writeAsStringAsync(
        caminhoArquivo,
        excelBase64,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      const podeCompartilhar =
        await Sharing.isAvailableAsync();

      if (!podeCompartilhar) {
        Alert.alert(
          'Excel gerado',
          `O arquivo foi gerado em:\n${caminhoArquivo}`
        );

        return;
      }

      await Sharing.shareAsync(caminhoArquivo, {
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Compartilhar Excel',
        UTI: 'com.microsoft.excel.xlsx',
      });

    } catch (error) {
      console.error(
        'Erro ao gerar Excel:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível gerar o arquivo Excel.'
      );
    } finally {
      setGerandoExcel(false);
    }
  }

  async function exportarPdfBruto() {
    if (gerandoPdf) {
      return;
    }

    try {
      setGerandoPdf(true);

      const entrevistados = await db.getAllAsync<{
        id: number;
        nome: string;
        comunidade: string | null;
        data_nascimento: string | null;
        observacoes: string | null;
        criado_em: string;
        atualizado_em: string;
        sync_status: string;
      }>(`
        SELECT
          id,
          nome,
          comunidade,
          data_nascimento,
          observacoes,
          criado_em,
          atualizado_em,
          sync_status
        FROM entrevistados
        ORDER BY id ASC
      `);

      const entrevistas = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
        data_entrevista: string;
        local_entrevista: string | null;
        observacoes: string | null;
        respostas: string | null;
        criado_em: string;
        atualizado_em: string;
        sync_status: string;
      }>(`
        SELECT
          id,
          entrevistado_id,
          data_entrevista,
          local_entrevista,
          observacoes,
          respostas,
          criado_em,
          atualizado_em,
          sync_status
        FROM entrevistas
        ORDER BY id ASC
      `);

      const localizacoes = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
        entrevista_id: number | null;
        latitude: number;
        longitude: number;
        precisao: number | null;
        altitude: number | null;
        registrado_em: string;
        sync_status: string;
      }>(`
        SELECT
          id,
          entrevistado_id,
          entrevista_id,
          latitude,
          longitude,
          precisao,
          altitude,
          registrado_em,
          sync_status
        FROM localizacoes
        ORDER BY id ASC
      `);

      function escaparHtml(valor: unknown) {
        return String(valor ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#039;');
      }

      const dataAtual = new Date().toLocaleDateString(
        'pt-BR'
      );

      let html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8" />

          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 30px;
              color: #111827;
            }

            h1 {
              font-size: 24px;
              margin-bottom: 5px;
            }

            h2 {
              font-size: 19px;
              margin-top: 30px;
              border-bottom: 2px solid #111827;
              padding-bottom: 8px;
            }

            h3 {
              font-size: 15px;
              margin-bottom: 4px;
            }

            .info {
              color: #6b7280;
              margin-bottom: 20px;
            }

            .card {
              border: 1px solid #d1d5db;
              padding: 12px;
              margin-bottom: 12px;
              border-radius: 6px;
              page-break-inside: avoid;
            }

            .linha {
              margin-bottom: 5px;
              font-size: 12px;
            }

            .campo {
              font-weight: bold;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
              font-size: 9px;
            }

            th,
            td {
              border: 1px solid #d1d5db;
              padding: 5px;
              text-align: left;
            }

            th {
              background: #f3f4f6;
              font-weight: bold;
            }

            .vazio {
              color: #6b7280;
              font-style: italic;
            }
          </style>
        </head>

        <body>

          <h1>Dados brutos das entrevistas</h1>

          <div class="info">
            Relatório técnico gerado em ${dataAtual}
          </div>

          <h2>Entrevistados</h2>
      `;

      if (entrevistados.length === 0) {
        html += `
          <p class="vazio">
            Nenhum entrevistado cadastrado.
          </p>
        `;
      } else {
        entrevistados.forEach((item) => {
          html += `
            <div class="card">
              <h3>
                ${escaparHtml(item.nome)}
              </h3>

              <div class="linha">
                <span class="campo">ID:</span>
                ${escaparHtml(item.id)}
              </div>

              <div class="linha">
                <span class="campo">Comunidade:</span>
                ${escaparHtml(item.comunidade)}
              </div>

              <div class="linha">
                <span class="campo">Data de nascimento:</span>
                ${escaparHtml(item.data_nascimento)}
              </div>

              <div class="linha">
                <span class="campo">Observações:</span>
                ${escaparHtml(item.observacoes)}
              </div>

              <div class="linha">
                <span class="campo">Criado em:</span>
                ${escaparHtml(item.criado_em)}
              </div>

              <div class="linha">
                <span class="campo">Atualizado em:</span>
                ${escaparHtml(item.atualizado_em)}
              </div>

              <div class="linha">
                <span class="campo">Sincronização:</span>
                ${escaparHtml(item.sync_status)}
              </div>
            </div>
          `;
        });
      }

      html += `
          <h2>Entrevistas</h2>
      `;

      if (entrevistas.length === 0) {
        html += `
          <p class="vazio">
            Nenhuma entrevista cadastrada.
          </p>
        `;
      } else {
        entrevistas.forEach((item) => {
          html += `
            <div class="card">
              <h3>
                Entrevista #${escaparHtml(item.id)}
              </h3>

              <div class="linha">
                <span class="campo">
                  ID do entrevistado:
                </span>
                ${escaparHtml(item.entrevistado_id)}
              </div>

              <div class="linha">
                <span class="campo">
                  Data da entrevista:
                </span>
                ${escaparHtml(item.data_entrevista)}
              </div>

              <div class="linha">
                <span class="campo">
                  Local:
                </span>
                ${escaparHtml(item.local_entrevista)}
              </div>

              <div class="linha">
                <span class="campo">
                  Respostas:
                </span>
                ${escaparHtml(item.respostas)}
              </div>

              <div class="linha">
                <span class="campo">
                  Observações:
                </span>
                ${escaparHtml(item.observacoes)}
              </div>

              <div class="linha">
                <span class="campo">
                  Criado em:
                </span>
                ${escaparHtml(item.criado_em)}
              </div>

              <div class="linha">
                <span class="campo">
                  Atualizado em:
                </span>
                ${escaparHtml(item.atualizado_em)}
              </div>

              <div class="linha">
                <span class="campo">
                  Sincronização:
                </span>
                ${escaparHtml(item.sync_status)}
              </div>
            </div>
          `;
        });
      }

      html += `
          <h2>Localizações GPS</h2>
      `;

      if (localizacoes.length === 0) {
        html += `
          <p class="vazio">
            Nenhuma localização GPS registrada.
          </p>
        `;
      } else {
        html += `
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Entrevistado</th>
                <th>Entrevista</th>
                <th>Latitude</th>
                <th>Longitude</th>
                <th>Precisão</th>
                <th>Altitude</th>
                <th>Registrado em</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
        `;

        localizacoes.forEach((item) => {
          html += `
            <tr>
              <td>${escaparHtml(item.id)}</td>
              <td>${escaparHtml(item.entrevistado_id)}</td>
              <td>${escaparHtml(item.entrevista_id)}</td>
              <td>${escaparHtml(item.latitude)}</td>
              <td>${escaparHtml(item.longitude)}</td>
              <td>${escaparHtml(item.precisao)}</td>
              <td>${escaparHtml(item.altitude)}</td>
              <td>${escaparHtml(item.registrado_em)}</td>
              <td>${escaparHtml(item.sync_status)}</td>
            </tr>
          `;
        });

        html += `
            </tbody>
          </table>
        `;
      }

      html += `
        </body>
        </html>
      `;

      const resultado =
        await Print.printToFileAsync({
          html,
          base64: true,
        });

      if (!resultado.base64) {
        throw new Error(
          'O PDF foi gerado, mas o conteúdo Base64 não foi retornado.'
        );
      }

      const nomeArquivo =
        `relatorio_dados_brutos_${Date.now()}.pdf`;

      const uriPdf =
        `${FileSystem.documentDirectory}${nomeArquivo}`;

      await FileSystem.writeAsStringAsync(
        uriPdf,
        resultado.base64,
        {
          encoding:
            FileSystem.EncodingType.Base64,
        }
      );

      const existe =
        await FileSystem.getInfoAsync(uriPdf);

      if (!existe.exists) {
        throw new Error(
          'O arquivo PDF não foi criado corretamente.'
        );
      }

      const podeCompartilhar =
        await Sharing.isAvailableAsync();

      if (!podeCompartilhar) {
        Alert.alert(
          'PDF gerado',
          'O PDF foi gerado, mas o compartilhamento não está disponível.'
        );

        return;
      }

      await Sharing.shareAsync(
        uriPdf,
        {
          mimeType: 'application/pdf',
          dialogTitle: 'Compartilhar PDF',
          UTI: 'com.adobe.pdf',
        }
      );

    } catch (error) {
      console.error(
        'Erro ao gerar PDF:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível gerar o PDF.'
      );
    } finally {
      setGerandoPdf(false);
    }
  }

  async function exportarExcelGrafico() {
    if (gerandoExcel) {
      return;
    }

    try {
      setGerandoExcel(true);

      const entrevistados = await db.getAllAsync<{
        id: number;
        nome: string;
        comunidade: string | null;
      }>(
        `SELECT
          id,
          nome,
          comunidade
        FROM entrevistados
        ORDER BY nome ASC`
      );

      const entrevistas = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
      }>(
        `SELECT
          id,
          entrevistado_id
        FROM entrevistas`
      );

      const localizacoes = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
        entrevista_id: number | null;
      }>(
        `SELECT
          id,
          entrevistado_id,
          entrevista_id
        FROM localizacoes`
      );

      const comunidades: Record<string, number> = {};

      entrevistados.forEach((item) => {
        const comunidade =
          item.comunidade?.trim() ||
          'Não informado';

        comunidades[comunidade] =
          (comunidades[comunidade] || 0) + 1;
      });

      const entrevistasPorComunidade:
        Record<string, number> = {};

      entrevistas.forEach((entrevista) => {
        const entrevistado =
          entrevistados.find(
            (item) =>
              item.id ===
              entrevista.entrevistado_id
          );

        const comunidade =
          entrevistado?.comunidade?.trim() ||
          'Não informado';

        entrevistasPorComunidade[comunidade] =
          (entrevistasPorComunidade[comunidade] ||
            0) + 1;
      });

      const totalEntrevistados =
        entrevistados.length;

      const totalEntrevistas =
        entrevistas.length;

      const totalGps =
        localizacoes.length;

      const dadosIndicadores = [
        {
          Indicador: 'Total de entrevistados',
          Valor: totalEntrevistados,
        },
        {
          Indicador: 'Total de entrevistas',
          Valor: totalEntrevistas,
        },
        {
          Indicador: 'Total de pontos GPS',
          Valor: totalGps,
        },
      ];

      const dadosComunidades =
        Object.entries(comunidades)
          .sort((a, b) => b[1] - a[1])
          .map(
            ([comunidade, quantidade]) => {
              const percentual =
                totalEntrevistados > 0
                  ? (quantidade /
                      totalEntrevistados) *
                    100
                  : 0;

              return {
                Comunidade: comunidade,
                Entrevistados: quantidade,
                Percentual:
                  `${percentual.toFixed(1)}%`,
                Distribuição:
                  '█'.repeat(
                    Math.max(
                      1,
                      Math.round(
                        percentual / 5
                      )
                    )
                  ),
              };
            }
          );

      const dadosEntrevistas =
        Object.entries(
          entrevistasPorComunidade
        )
          .sort((a, b) => b[1] - a[1])
          .map(
            ([comunidade, quantidade]) => ({
              Comunidade: comunidade,
              Entrevistas: quantidade,
              Distribuição:
                '█'.repeat(
                  Math.max(1, quantidade)
                ),
            })
          );

      const workbook =
        XLSX.utils.book_new();

      const wsIndicadores =
        XLSX.utils.json_to_sheet(
          dadosIndicadores
        );

      const wsComunidades =
        XLSX.utils.json_to_sheet(
          dadosComunidades
        );

      const wsEntrevistas =
        XLSX.utils.json_to_sheet(
          dadosEntrevistas
        );

      XLSX.utils.book_append_sheet(
        workbook,
        wsIndicadores,
        'Indicadores'
      );

      XLSX.utils.book_append_sheet(
        workbook,
        wsComunidades,
        'Comunidades'
      );

      XLSX.utils.book_append_sheet(
        workbook,
        wsEntrevistas,
        'Entrevistas'
      );

      wsIndicadores['!cols'] = [
        { wch: 30 },
        { wch: 15 },
      ];

      wsComunidades['!cols'] = [
        { wch: 30 },
        { wch: 15 },
        { wch: 15 },
        { wch: 30 },
      ];

      wsEntrevistas['!cols'] = [
        { wch: 30 },
        { wch: 15 },
        { wch: 30 },
      ];

      const arquivo =
        `relatorio_grafico_${Date.now()}.xlsx`;

      const uri =
        `${FileSystem.cacheDirectory}${arquivo}`;

      const excelBase64 =
        XLSX.write(workbook, {
          type: 'base64',
          bookType: 'xlsx',
        });

      await FileSystem.writeAsStringAsync(
        uri,
        excelBase64,
        {
          encoding:
            FileSystem.EncodingType.Base64,
        }
      );

      const podeCompartilhar =
        await Sharing.isAvailableAsync();

      if (!podeCompartilhar) {
        Alert.alert(
          'Excel gerado',
          'O arquivo foi gerado, mas o compartilhamento não está disponível.'
        );

        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle:
          'Compartilhar relatório gráfico',
        UTI: 'com.microsoft.excel.xlsx',
      });

    } catch (erro) {
      console.error(
        'Erro ao gerar Excel gráfico:',
        erro
      );

      Alert.alert(
        'Erro',
        'Não foi possível gerar o relatório gráfico em Excel.'
      );
    } finally {
      setGerandoExcel(false);
    }
  }

  async function exportarPdfGrafico() {
    if (gerandoPdf) {
      return;
    }

    try {
      setGerandoPdf(true);

      const entrevistados = await db.getAllAsync<{
        id: number;
        nome: string;
        comunidade: string | null;
      }>(
        `SELECT
          id,
          nome,
          comunidade
        FROM entrevistados
        ORDER BY nome ASC`
      );

      const entrevistas = await db.getAllAsync<{
        id: number;
        entrevistado_id: number;
      }>(
        `SELECT
          id,
          entrevistado_id
        FROM entrevistas`
      );

      const localizacoes = await db.getAllAsync<{
        id: number;
      }>(
        `SELECT
          id
        FROM localizacoes`
      );

      const comunidades: Record<string, number> = {};

      entrevistados.forEach((item) => {
        const comunidade =
          item.comunidade?.trim() ||
          'Não informado';

        comunidades[comunidade] =
          (comunidades[comunidade] || 0) + 1;
      });

      const entrevistasPorComunidade:
        Record<string, number> = {};

      entrevistas.forEach((entrevista) => {
        const entrevistado =
          entrevistados.find(
            (item) =>
              item.id ===
              entrevista.entrevistado_id
          );

        const comunidade =
          entrevistado?.comunidade?.trim() ||
          'Não informado';

        entrevistasPorComunidade[comunidade] =
          (entrevistasPorComunidade[comunidade] ||
            0) + 1;
      });

      const totalEntrevistados =
        entrevistados.length;

      const totalEntrevistas =
        entrevistas.length;

      const totalGps =
        localizacoes.length;

      const maxComunidade =
        Math.max(
          ...Object.values(comunidades),
          1
        );

      const maxEntrevistas =
        Math.max(
          ...Object.values(
            entrevistasPorComunidade
          ),
          1
        );

      const linhasComunidades =
        Object.entries(comunidades)
          .sort((a, b) => b[1] - a[1])
          .map(
            ([comunidade, quantidade]) => {
              const percentual =
                totalEntrevistados > 0
                  ? (quantidade /
                      totalEntrevistados) *
                    100
                  : 0;

              const largura =
                Math.round(
                  (quantidade /
                    maxComunidade) *
                    100
                );

              return `
                <div class="grafico-item">
                  <div class="grafico-cabecalho">
                    <span>
                      ${comunidade}
                    </span>

                    <strong>
                      ${quantidade}
                    </strong>
                  </div>

                  <div class="barra-fundo">
                    <div
                      class="barra"
                      style="width: ${largura}%"
                    ></div>
                  </div>

                  <div class="percentual">
                    ${percentual.toFixed(1)}%
                  </div>
                </div>
              `;
            }
          )
          .join('');

      const linhasEntrevistas =
        Object.entries(
          entrevistasPorComunidade
        )
          .sort((a, b) => b[1] - a[1])
          .map(
            ([comunidade, quantidade]) => {
              const largura =
                Math.round(
                  (quantidade /
                    maxEntrevistas) *
                    100
                );

              return `
                <div class="grafico-item">
                  <div class="grafico-cabecalho">
                    <span>
                      ${comunidade}
                    </span>

                    <strong>
                      ${quantidade}
                    </strong>
                  </div>

                  <div class="barra-fundo">
                    <div
                      class="barra barra-entrevista"
                      style="width: ${largura}%"
                    ></div>
                  </div>
                </div>
              `;
            }
          )
          .join('');

      const html = `
        <!DOCTYPE html>

        <html>
          <head>
            <meta charset="UTF-8">

            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 35px;
                color: #222;
              }

              h1 {
                font-size: 26px;
                margin-bottom: 5px;
              }

              h2 {
                font-size: 19px;
                margin-top: 30px;
                margin-bottom: 15px;
              }

              .subtitulo {
                color: #666;
                margin-bottom: 25px;
              }

              .indicadores {
                display: flex;
                gap: 12px;
                margin-bottom: 25px;
              }

              .card {
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 15px;
                width: 30%;
                box-sizing: border-box;
              }

              .card-titulo {
                font-size: 12px;
                color: #666;
              }

              .card-valor {
                font-size: 25px;
                font-weight: bold;
                margin-top: 8px;
              }

              .grafico {
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 18px;
                margin-bottom: 25px;
              }

              .grafico-item {
                margin-bottom: 18px;
              }

              .grafico-cabecalho {
                display: flex;
                justify-content: space-between;
                margin-bottom: 6px;
                font-size: 13px;
              }

              .barra-fundo {
                width: 100%;
                height: 18px;
                background: #eeeeee;
                border-radius: 5px;
                overflow: hidden;
              }

              .barra {
                height: 18px;
                background: #333333;
                border-radius: 5px;
              }

              .barra-entrevista {
                background: #666666;
              }

              .percentual {
                font-size: 11px;
                color: #666;
                margin-top: 3px;
              }

              .resumo {
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 18px;
                margin-top: 25px;
              }

              .rodape {
                margin-top: 40px;
                font-size: 10px;
                color: #777;
                text-align: center;
              }
            </style>
          </head>

          <body>

            <h1>
              Relatório gráfico
            </h1>

            <div class="subtitulo">
              Resumo dos dados registrados
              no aplicativo
            </div>

            <div class="indicadores">

              <div class="card">
                <div class="card-titulo">
                  Entrevistados
                </div>

                <div class="card-valor">
                  ${totalEntrevistados}
                </div>
              </div>

              <div class="card">
                <div class="card-titulo">
                  Entrevistas
                </div>

                <div class="card-valor">
                  ${totalEntrevistas}
                </div>
              </div>

              <div class="card">
                <div class="card-titulo">
                  Pontos GPS
                </div>

                <div class="card-valor">
                  ${totalGps}
                </div>
              </div>

            </div>

            <h2>
              Entrevistados por comunidade
            </h2>

            <div class="grafico">
              ${linhasComunidades}
            </div>

            <h2>
              Entrevistas por comunidade
            </h2>

            <div class="grafico">
              ${linhasEntrevistas}
            </div>

            <div class="resumo">

              <h2>
                Resumo geral
              </h2>

              <p>
                O sistema possui
                <strong>
                  ${totalEntrevistados}
                </strong>
                entrevistado(s),
                <strong>
                  ${totalEntrevistas}
                </strong>
                entrevista(s) e
                <strong>
                  ${totalGps}
                </strong>
                ponto(s) de localização
                GPS registrado(s).
              </p>

            </div>

            <div class="rodape">
              Relatório gerado pelo aplicativo
              de entrevistas
            </div>

          </body>
        </html>
      `;

      const resultado =
        await Print.printToFileAsync({
          html,
          base64: true,
        });

      if (!resultado.base64) {
        throw new Error(
          'O PDF foi gerado, mas o conteúdo Base64 não foi retornado.'
        );
      }

      const nomeArquivo =
        `relatorio_grafico_${Date.now()}.pdf`;

      const uriPdf =
        `${FileSystem.documentDirectory}${nomeArquivo}`;

      await FileSystem.writeAsStringAsync(
        uriPdf,
        resultado.base64,
        {
          encoding:
            FileSystem.EncodingType.Base64,
        }
      );

      const existe =
        await FileSystem.getInfoAsync(uriPdf);

      if (!existe.exists) {
        throw new Error(
          'O arquivo PDF não foi criado corretamente.'
        );
      }

      const podeCompartilhar =
        await Sharing.isAvailableAsync();

      if (!podeCompartilhar) {
        Alert.alert(
          'PDF gerado',
          'O PDF foi gerado, mas o compartilhamento não está disponível.'
        );

        return;
      }

      await Sharing.shareAsync(
        uriPdf,
        {
          mimeType: 'application/pdf',
          dialogTitle:
            'Compartilhar relatório gráfico',
          UTI: 'com.adobe.pdf',
        }
      );

    } catch (erro) {
      console.error(
        'Erro ao gerar PDF gráfico:',
        erro
      );

      Alert.alert(
        'Erro',
        'Não foi possível gerar o relatório gráfico em PDF.'
      );
    } finally {
      setGerandoPdf(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>
        Exportar dados
      </Text>

      <Text style={styles.subtitle}>
        Escolha o tipo de relatório que deseja gerar.
      </Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Dados completos
        </Text>

        <Text style={styles.description}>
          Contém as informações técnicas e completas
          registradas no sistema, incluindo IDs,
          entrevistas e coordenadas GPS.
        </Text>

        <TouchableOpacity
          style={[
            styles.button,
            gerandoExcel && styles.buttonDisabled,
          ]}
          onPress={exportarExcelBruto}
          disabled={gerandoExcel}
        >
          <Text style={styles.buttonText}>
            {gerandoExcel
              ? 'Gerando Excel...'
              : 'Excel — Dados brutos'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.buttonSecondary,
            gerandoPdf && styles.buttonDisabled,
          ]}
          onPress={exportarPdfBruto}
          disabled={gerandoPdf}
        >
          <Text style={styles.buttonSecondaryText}>
            {gerandoPdf
              ? 'Gerando PDF...'
              : 'PDF — Dados brutos'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Relatório gráfico
        </Text>

        <Text style={styles.description}>
          Relatório organizado para apresentação,
          com indicadores, tabelas resumidas e
          gráficos.
        </Text>

        <TouchableOpacity
          style={[
            styles.button,
            gerandoExcel && styles.buttonDisabled,
          ]}
          onPress={exportarExcelGrafico}
          disabled={gerandoExcel}
        >
          <Text style={styles.buttonText}>
            {gerandoExcel
              ? 'Gerando Excel...'
              : 'Excel — Relatório gráfico'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.buttonSecondary,
            gerandoPdf && styles.buttonDisabled,
          ]}
          onPress={exportarPdfGrafico}
          disabled={gerandoPdf}
        >
          <Text style={styles.buttonSecondaryText}>
            {gerandoPdf
              ? 'Gerando PDF...'
              : 'PDF — Relatório gráfico'}
          </Text>
        </TouchableOpacity>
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
    fontWeight: '700',
    color: '#1f6f54',
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    marginBottom: 20,
  },

  section: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 18,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f6f54',
    marginBottom: 8,
  },

  description: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 21,
    marginBottom: 16,
  },

  button: {
    backgroundColor: '#1f6f54',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },

  buttonSecondary: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },

  buttonSecondaryText: {
    color: '#1f6f54',
    fontSize: 15,
    fontWeight: '600',
  },
});