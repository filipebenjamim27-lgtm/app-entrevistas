import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';

import { inicializarBanco } from '@/database/database';

export default function RootLayout() {
  return (
    <SQLiteProvider
      databaseName="entrevistas.db"
      onInit={inicializarBanco}
    >
      <Stack>
        <Stack.Screen
          name="index"
          options={{ title: 'Início' }}
        />

        <Stack.Screen
          name="entrevistados"
          options={{ title: 'Entrevistados' }}
        />

        <Stack.Screen
          name="novo-entrevistado"
          options={{ title: 'Novo entrevistado' }}
        />

        <Stack.Screen
          name="entrevistado"
          options={{ title: 'Entrevistado' }}
        />

        <Stack.Screen
          name="nova-entrevista"
          options={{ title: 'Nova entrevista' }}
        />

        <Stack.Screen
          name="gps"
          options={{ title: 'Localização GPS' }}
        />

        <Stack.Screen
          name="mapa"
          options={{ title: 'Mapa' }}
        />

        <Stack.Screen
  name="editar-entrevistado"
  options={{ title: 'Editar entrevistado' }}
/>

<Stack.Screen
  name="editar-entrevista"
  options={{ title: 'Editar entrevista' }}
/>

<Stack.Screen
  name="Sincronizacao"
  options={{ title: 'Sincronização' }}
/>
<Stack.Screen
  name="relatorios"
  options={{ title: 'Relatórios' }}
/>

<Stack.Screen
  name="exportar"
  options={{ title: 'Exportar dados' }}
/>
      </Stack>
    </SQLiteProvider>
  );
}