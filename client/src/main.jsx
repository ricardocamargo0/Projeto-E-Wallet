/* ANOTAÇÃO DO PROJETO
 * PONTO DE ENTRADA DO FRONTEND: monta a aplicação React no HTML, ativa a navegação do React Router e carrega os estilos globais.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </React.StrictMode>
);
