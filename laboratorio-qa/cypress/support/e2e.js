// Comandos reutilizáveis (equivalem às "keywords" do Robot Framework)

// Restaura a massa de dados pela API: rápido e não depende da tela
Cypress.Commands.add('resetarDados', () => {
  cy.request('POST', '/api/reset');
});

// Login pela TELA (use quando o login é o que está sendo testado)
Cypress.Commands.add('loginPelaTela', (email, senha = '123456') => {
  cy.visit('/');
  cy.get('#email').type(email);
  cy.get('#senha').type(senha, { log: false });
  cy.get('#btn-entrar').click();
});

// Login pela API (atalho para quando o login NÃO é o foco do teste)
Cypress.Commands.add('loginPelaApi', (email, senha = '123456') => {
  cy.request('POST', '/api/login', { email, senha }).then(({ body }) => {
    cy.visit('/', {
      onBeforeLoad(janela) {
        janela.sessionStorage.setItem('token', body.token);
        janela.sessionStorage.setItem('usuario', JSON.stringify(body.usuario));
      },
    });
  });
});
