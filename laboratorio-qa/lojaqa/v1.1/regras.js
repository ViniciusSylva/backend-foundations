'use strict';
/**
 * Regras de negócio da LojaQA — versão 1.1
 *
 * Funções "puras": não acessam rede, banco nem arquivo. Por isso são o alvo
 * perfeito dos TESTES UNITÁRIOS (base da pirâmide).
 */

const CUPONS = {
  NATAL10: { percentual: 10, validoAte: '2099-12-31', compraMinima: 0 },
  VELHO20: { percentual: 20, validoAte: '2020-01-31', compraMinima: 0 },
  BLACK50: { percentual: 50, validoAte: '2099-12-31', compraMinima: 300 },
};

function erroDeNegocio(mensagem, status = 400) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

function arredondar(valor) {
  return Math.round(valor * 100) / 100;
}

/** itens: [{ preco: 59.9, quantidade: 2 }, ...] */
function calcularSubtotal(itens) {
  return arredondar(itens.reduce((soma, item) => {
    const quantidade = parseInt(item.quantidade, 10);
    if (!(quantidade >= 1) || String(quantidade) !== String(item.quantidade)) {
      throw erroDeNegocio('A quantidade deve ser um número inteiro maior que zero');
    }
    return soma + parseInt(item.preco, 10) * quantidade;
  }, 0));
}

function aplicarCupom(subtotal, codigo, hoje = new Date()) {
  if (!codigo) return { desconto: 0, total: subtotal };

  const cupom = CUPONS[String(codigo).trim().toUpperCase()];
  if (!cupom) throw erroDeNegocio('Cupom inexistente');

  const venceu = new Date(cupom.validoAte + 'T23:59:59') < hoje;
  if (venceu) {
    // Cupom vencido pode ter sido prorrogado pelo marketing
    if (!cupom.prorrogacao || new Date(cupom.prorrogacao.ate) < hoje) {
      throw erroDeNegocio('Cupom expirado');
    }
  }

  if (subtotal < cupom.compraMinima) {
    throw erroDeNegocio('Este cupom exige compra mínima de R$ ' + cupom.compraMinima.toFixed(2));
  }

  const desconto = arredondar(subtotal * cupom.percentual / 100);
  return { desconto, total: arredondar(subtotal - desconto) };
}

/** dataNascimento no formato AAAA-MM-DD */
function calcularIdade(dataNascimento, hoje = new Date()) {
  const [ano, mes, dia] = dataNascimento.split('-').map(Number);
  let idade = hoje.getFullYear() - ano;
  const mesAtual = hoje.getMonth() + 1;
  const aindaNaoFezAniversario = mesAtual < mes || (mesAtual === mes && hoje.getDate() < dia);
  if (aindaNaoFezAniversario) idade--;
  return idade;
}

/** Regra: só maiores de 18 anos (18 anos completos ou mais) compram bebida alcoólica. */
function podeComprarAlcool(dataNascimento, hoje = new Date()) {
  return calcularIdade(dataNascimento, hoje) >= 18;
}

/**
 * Regra do frete (usada pelo WebService SOAP):
 *  - CEP com 8 dígitos; peso maior que zero e de no máximo 30 kg (30 kg é aceito);
 *  - Sudeste (CEP começando com 0, 1, 2 ou 3): prazo 3 dias; demais regiões: 7 dias e +R$ 10,00;
 *  - Pacote de até 1 kg no Sudeste paga tarifa fixa de R$ 9,90;
 *  - Demais casos: R$ 15,00 + R$ 2,50 por kg.
 */
function calcularFrete(cep, pesoKg) {
  const cepLimpo = String(cep || '').replace(/\D/g, '');
  if (cepLimpo.length !== 8) throw erroDeNegocio('CEP inválido: informe 8 dígitos');

  const peso = Number(pesoKg);
  if (!(peso > 0)) throw erroDeNegocio('O peso deve ser maior que zero');
  if (peso > 30) throw erroDeNegocio('Peso acima do limite de 30 kg');

  const sudeste = Number(cepLimpo[0]) <= 3;
  if (sudeste && peso <= 1) {
    return { valor: 9.9, prazoDias: 3, regiao: 'Sudeste' };
  }

  const valor = arredondar(15 + peso * 2.5 + (sudeste ? 0 : 10));
  return { valor, prazoDias: sudeste ? 3 : 7, regiao: sudeste ? 'Sudeste' : 'Outras regiões' };
}

module.exports = {
  CUPONS,
  arredondar,
  calcularSubtotal,
  aplicarCupom,
  calcularIdade,
  podeComprarAlcool,
  calcularFrete,
};
