/* ANOTAÇÃO DO PROJETO
 * JAVASCRIPT ANTIGO DE LOGIN: lógica da versão anterior, preservada como histórico.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

// login.js — E-Wallet
// Validações futuras de login podem ser adicionadas aqui.

document.querySelector('form')?.addEventListener('submit', function (e) {
    const email = this.querySelector('input[type="email"]').value;
    const senha = this.querySelector('input[type="password"]').value;

    if (!email || !senha) {
        e.preventDefault();
        alert('Por favor, preencha todos os campos.');
    }
    // Aqui poderia ser feita autenticação via API
});