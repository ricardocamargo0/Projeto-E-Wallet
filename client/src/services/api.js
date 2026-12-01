/* ANOTAÇÃO DO PROJETO
 * CLIENTE HTTP DA APLICAÇÃO: centraliza chamadas à API, envio de cookies, obtenção do token CSRF e tratamento padronizado das respostas.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

const API_BASE = `${(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api`;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set(['/auth/login', '/auth/register', '/auth/logout']);

async function fetchCsrfToken() {
  const response = await fetch(`${API_BASE}/auth/csrf`, { credentials: 'include' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.csrfToken) throw new Error(data.message || 'Não foi possível validar a segurança da sessão. Entre novamente.');
  return data.csrfToken;
}
export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (!SAFE_METHODS.has(method) && !CSRF_EXEMPT_PATHS.has(path)) headers['X-CSRF-Token'] = await fetchCsrfToken();
  const response = await fetch(`${API_BASE}${path}`, { ...options, method, credentials: 'include', headers });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Não foi possível concluir a operação.');
  return data;
}
