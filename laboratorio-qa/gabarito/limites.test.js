/**
 * GABARITO do exercício de VALOR LIMITE e CAIXA BRANCA (capítulos 3 e 4 do guia).
 * Copie para testes/unitarios/ e rode:  npm run test:unit
 *
 * Na v1.0, 3 destes testes FALHAM. Cada falha é um defeito encontrado:
 *   - 18 anos exatos: a regra diz "18 anos ou mais", o código usa "> 18"      (D01)
 *   - cupom vencido: o código acessa cupom.prorrogacao, que não existe        (D02)
 *   - 30 kg exatos: a regra diz "no máximo 30 kg", o código usa "< 30"        (D10)
 */
const versao = process.env.VERSAO || '1.0';
const regras = require(`../../lojaqa/v${versao}/regras`);

const HOJE = new Date('2026-06-15T12:00:00');

describe(`Valores limite — v${versao}`, () => {
  // Partição de idade: [0..17] não pode | [18..] pode. Limites: 17 e 18.
  test('quem faz 18 anos HOJE já pode comprar bebida', () => {
    expect(regras.podeComprarAlcool('2008-06-15', HOJE)).toBe(true);
  });

  test('quem faz 18 anos AMANHÃ ainda não pode', () => {
    expect(regras.podeComprarAlcool('2008-06-16', HOJE)).toBe(false);
  });

  // Partição de peso: (0..30] aceita | acima de 30 recusa. Limites: 30 e 30,01.
  test('30 kg exatos é aceito', () => {
    expect(regras.calcularFrete('01310100', 30)).toEqual({ valor: 90, prazoDias: 3, regiao: 'Sudeste' });
  });

  test('30,01 kg é recusado', () => {
    expect(() => regras.calcularFrete('01310100', 30.01)).toThrow('limite de 30 kg');
  });

  // Caminhos que a cobertura mostrou sem teste (caixa branca)
  test('pacote de até 1 kg no Sudeste paga tarifa fixa de R$ 9,90', () => {
    expect(regras.calcularFrete('01310100', 1)).toEqual({ valor: 9.9, prazoDias: 3, regiao: 'Sudeste' });
  });

  test('BLACK50 com compra de exatamente R$ 300 é aceito', () => {
    expect(regras.aplicarCupom(300, 'BLACK50', HOJE)).toEqual({ desconto: 150, total: 150 });
  });

  test('BLACK50 com compra de R$ 299,99 é recusado', () => {
    expect(() => regras.aplicarCupom(299.99, 'BLACK50', HOJE)).toThrow('compra mínima');
  });

  test('cupom vencido é recusado com a mensagem "Cupom expirado"', () => {
    expect(() => regras.aplicarCupom(100, 'VELHO20', HOJE)).toThrow('Cupom expirado');
  });
});
