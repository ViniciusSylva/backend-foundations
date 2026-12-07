/**
 * Fluxos completos de compra (E2E = topo da pirâmide). Poucos, só os críticos.
 */
describe('Compra - LojaQA', () => {
  beforeEach(() => cy.resetarDados());

  it('compra com cupom: mostra o total com desconto e o pedido aparece em "Meus pedidos"', () => {
    cy.loginPelaApi('ana@lojaqa.com');
    cy.get('[data-testid="adicionar-1"]').click().click(); // 2 camisetas
    cy.get('#cupom').type('NATAL10');
    cy.contains('button', 'Finalizar compra').click();

    cy.get('#mensagem-pedido')
      .should('have.class', 'sucesso')
      .and('contain', 'confirmado')
      .and('contain', 'R$ 107,82');
    cy.get('#meus-pedidos li').should('have.length', 1);
  });

  it('menor de idade é barrado na compra de bebida', () => {
    cy.loginPelaApi('bruno@lojaqa.com');
    cy.get('[data-testid="adicionar-3"]').click();
    cy.contains('button', 'Finalizar compra').click();
    cy.get('#mensagem-pedido').should('have.class', 'erro').and('contain', 'menores de 18');
  });

  it('a tela não deixa finalizar com quantidade zero', () => {
    cy.loginPelaApi('ana@lojaqa.com');
    cy.get('[data-testid="adicionar-2"]').click();
    cy.get('#carrinho .quantidade').clear().type('0').blur();
    cy.contains('button', 'Finalizar compra').click();
    cy.get('#mensagem-pedido').should('contain', 'Quantidade inválida');
  });

  it('duplo clique em "Finalizar compra" cria UM pedido só', () => {
    cy.loginPelaApi('ana@lojaqa.com');
    cy.get('[data-testid="adicionar-2"]').click();
    cy.contains('button', 'Finalizar compra').dblclick();
    cy.get('#mensagem-pedido').should('contain', 'confirmado');
    cy.wait(500); // dá tempo de um eventual segundo pedido chegar
    cy.request('POST', '/api/login', { email: 'ana@lojaqa.com', senha: '123456' }).then(({ body }) => {
      cy.request({ url: '/api/pedidos', headers: { Authorization: 'Bearer ' + body.token } })
        .its('body').should('have.length', 1);
    });
  });
});
