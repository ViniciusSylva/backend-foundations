/**
 * TESTES UNITÁRIOS — base da pirâmide.
 * Testam as funções de lojaqa/v<versão>/regras.js isoladas: sem servidor, sem rede.
 *
 * Rodar:            npm run test:unit
 * Rodar na v1.1:    (PowerShell)  $env:VERSAO="1.1"; npm run test:unit
 *                   (cmd)         set VERSAO=1.1 && npm run test:unit
 */
const versao = process.env.VERSAO || '1.0';
const regras = require(`../../lojaqa/v${versao}/regras`);

// Data fixa: o teste não pode depender do dia em que roda
const HOJE = new Date('2026-06-15T12:00:00');

describe(`Regras da LojaQA v${versao}`, () => {
  describe('calcularSubtotal', () => {
    test('soma preço x quantidade de cada item', () => {
      const itens = [
        { preco: 59.9, quantidade: 2 },
        { preco: 29.9, quantidade: 1 },
      ];
      expect(regras.calcularSubtotal(itens)).toBe(149.7);
    });

    test('carrinho com um item só', () => {
      expect(regras.calcularSubtotal([{ preco: 89.9, quantidade: 1 }])).toBe(89.9);
    });
  });

  describe('aplicarCupom', () => {
    test('NATAL10 dá 10% de desconto', () => {
      expect(regras.aplicarCupom(100, 'NATAL10', HOJE)).toEqual({ desconto: 10, total: 90 });
    });

    test('o código do cupom não diferencia maiúsculas de minúsculas', () => {
      expect(regras.aplicarCupom(100, 'natal10', HOJE).total).toBe(90);
    });

    test('sem cupom, o total é o próprio subtotal', () => {
      expect(regras.aplicarCupom(80, '', HOJE)).toEqual({ desconto: 0, total: 80 });
    });

    test('cupom inexistente é recusado com erro de negócio (400)', () => {
      expect(() => regras.aplicarCupom(100, 'NAOEXISTE', HOJE)).toThrow('Cupom inexistente');
    });
  });

  describe('calcularIdade e podeComprarAlcool', () => {
    test('calcula a idade de quem já fez aniversário no ano', () => {
      expect(regras.calcularIdade('1990-05-10', HOJE)).toBe(36);
    });

    test('calcula a idade de quem ainda não fez aniversário no ano', () => {
      expect(regras.calcularIdade('1990-12-25', HOJE)).toBe(35);
    });

    test('adulto de 30 anos pode comprar bebida', () => {
      expect(regras.podeComprarAlcool('1996-01-01', HOJE)).toBe(true);
    });

    test('adolescente de 16 anos não pode comprar bebida', () => {
      expect(regras.podeComprarAlcool('2010-01-01', HOJE)).toBe(false);
    });
  });

  describe('calcularFrete', () => {
    test('Sudeste, 2 kg: R$ 15 + 2 x R$ 2,50 = R$ 20, em 3 dias', () => {
      expect(regras.calcularFrete('01310-100', 2)).toEqual({ valor: 20, prazoDias: 3, regiao: 'Sudeste' });
    });

    test('fora do Sudeste soma R$ 10 e leva 7 dias', () => {
      expect(regras.calcularFrete('88010000', 2)).toEqual({ valor: 30, prazoDias: 7, regiao: 'Outras regiões' });
    });

    test('CEP com menos de 8 dígitos é recusado', () => {
      expect(() => regras.calcularFrete('123', 2)).toThrow('CEP inválido');
    });

    test('peso zero é recusado', () => {
      expect(() => regras.calcularFrete('01310100', 0)).toThrow('maior que zero');
    });
  });
});
