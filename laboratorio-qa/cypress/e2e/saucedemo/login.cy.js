/**
 * Testes num site REAL e público, feito para praticar automação: https://www.saucedemo.com
 * Usuários: standard_user, locked_out_user, problem_user ... senha: secret_sauce
 */
const SITE = 'https://www.saucedemo.com';

describe('SauceDemo', () => {
  beforeEach(() => cy.visit(SITE));

  it('login válido leva à vitrine de produtos', () => {
    cy.get('[data-test="username"]').type('standard_user');
    cy.get('[data-test="password"]').type('secret_sauce');
    cy.get('[data-test="login-button"]').click();
    cy.url().should('include', '/inventory.html');
    cy.get('[data-test="inventory-item"]').should('have.length', 6);
  });

  it('usuário bloqueado vê a mensagem de bloqueio', () => {
    cy.get('[data-test="username"]').type('locked_out_user');
    cy.get('[data-test="password"]').type('secret_sauce');
    cy.get('[data-test="login-button"]').click();
    cy.get('[data-test="error"]').should('contain', 'Sorry, this user has been locked out.');
  });

  it('compra completa: carrinho, checkout e confirmação', () => {
    cy.get('[data-test="username"]').type('standard_user');
    cy.get('[data-test="password"]').type('secret_sauce');
    cy.get('[data-test="login-button"]').click();

    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('[data-test="shopping-cart-badge"]').should('have.text', '1');
    cy.get('[data-test="shopping-cart-link"]').click();
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="firstName"]').type('Maria');
    cy.get('[data-test="lastName"]').type('Teste');
    cy.get('[data-test="postalCode"]').type('01310100');
    cy.get('[data-test="continue"]').click();
    cy.get('[data-test="finish"]').click();
    cy.get('[data-test="complete-header"]').should('have.text', 'Thank you for your order!');
  });
});
