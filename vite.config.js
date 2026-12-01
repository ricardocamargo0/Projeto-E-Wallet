/* ANOTAÇÃO DO PROJETO
 * CONFIGURAÇÃO DO VITE: ativa o plugin React e encaminha chamadas /api para a API local durante o desenvolvimento.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3000'
    }
  }
});
