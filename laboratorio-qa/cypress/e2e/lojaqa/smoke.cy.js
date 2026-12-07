/**
 * SMOKE TEST da LojaQA: os 5 fluxos que dizem "o sistema está de pé".
 * Roda em segundos, logo depois de cada deploy.  ->  npm run cy:smoke
 */
describe('Smoke - LojaQA', () => {
  beforeEach(() => cy.resetarDados());

  it('API de saúde responde ok', () => {
    cy.request('/api/saude').its('body.status').should('eq', 'ok');
  });

  it('a página inicial abre com a tela de login', () => {
    cy.visit('/');
    cy.get('#tela-login').should('be.visible');
    cy.get('#btn-entrar').should('be.enabled');
  });

  it('o cliente consegue entrar', () => {
    cy.loginPelaTela('ana@lojaqa.com');
    cy.get('#nome-usuario').should('have.text', 'Ana Souza');
  });

  it('a vitrine lista produtos e a busca filtra', () => {
    cy.loginPelaApi('ana@lojaqa.com');
    cy.get('#lista-produtos .produto').should('have.length.at.least', 1);
    cy.get('#busca').type('caneca');
    cy.get('#lista-produtos .produto').should('have.length', 1).and('contain', 'Caneca');
  });

  it('é possível colocar um item no carrinho', () => {
    cy.loginPelaApi('ana@lojaqa.com');
    cy.get('[data-testid="adicionar-1"]').click();
    cy.get('#carrinho .item-carrinho').should('have.length', 1);
    cy.get('#subtotal').should('have.text', 'R$ 59,90');
  });
});
