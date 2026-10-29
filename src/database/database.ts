import * as SQLite from 'expo-sqlite';

export async function inicializarBanco(
  db: SQLite.SQLiteDatabase
) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS entrevistados (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      comunidade TEXT,
      data_nascimento TEXT,
      observacoes TEXT,
      criado_em TEXT NOT NULL,
      atualizado_em TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pendente'
    );

    CREATE TABLE IF NOT EXISTS entrevistas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entrevistado_id INTEGER NOT NULL,
      data_entrevista TEXT NOT NULL,
      local_entrevista TEXT,
      observacoes TEXT,
      respostas TEXT,
      criado_em TEXT NOT NULL,
      atualizado_em TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pendente',

      FOREIGN KEY (entrevistado_id)
        REFERENCES entrevistados(id)
    );

    CREATE TABLE IF NOT EXISTS localizacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

      entrevistado_id INTEGER NOT NULL,

      entrevista_id INTEGER,

      latitude REAL NOT NULL,

      longitude REAL NOT NULL,

      precisao REAL,

      altitude REAL,

      registrado_em TEXT NOT NULL,

      sync_status TEXT NOT NULL DEFAULT 'pendente',

      FOREIGN KEY (entrevistado_id)
        REFERENCES entrevistados(id),

      FOREIGN KEY (entrevista_id)
        REFERENCES entrevistas(id)
    );

    CREATE TABLE IF NOT EXISTS fila_sincronizacao (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

      tabela TEXT NOT NULL,

      registro_id INTEGER NOT NULL,

      operacao TEXT NOT NULL,

      criado_em TEXT NOT NULL,

      tentativas INTEGER NOT NULL DEFAULT 0,

      ultimo_erro TEXT
    );
  `);
}