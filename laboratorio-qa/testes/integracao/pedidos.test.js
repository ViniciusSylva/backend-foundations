/**
 * TESTES DE INTEGRAÇÃO — meio da pirâmide.
 * Conversam com a LojaQA DE VERDADE (servidor rodando), passando por API + "banco"
 * + serviço de e-mail. Conferem a "costura" entre as partes.
 *
 * Antes de rodar, suba a loja em outro terminal:   npm run loja
 * Depois:                                          npm run test:integracao
 * Outra URL (ex.: ambiente QA na porta 3001):      $env:BASE_URL="http://localhost:3001"
 */
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function chamar(metodo, caminho, corpo, token) {
  const resposta = await fetch(BASE_URL + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  return { status: resposta.status, dados: await resposta.json() };
}

async function login(email, senha = '123456') {
  const { dados } = await chamar('POST', '/api/login', { email, senha });
  return dados.token;
}

beforeEach(async () => {
  // Isolamento: cada teste começa com a massa de dados original
  await chamar('POST', '/api/reset');
});

describe('Login', () => {
  test('credenciais certas devolvem 200 e um token', async () => {
    const { status, dados } = await chamar('POST', '/api/login', { email: 'ana@lojaqa.com', senha: '123456' });
    expect(status).toBe(200);
    expect(typeof dados.token).toBe('string');
  });

  test('senha errada devolve 401', async () => {
    const { status } = await chamar('POST', '/api/login', { email: 'ana@lojaqa.com', senha: 'errada' });
    expect(status).toBe(401);
  });
});

describe('Pedido: API + estoque + e-mail', () => {
  test('pedido sem cupom: 201, total certo, baixa o estoque e envia o e-mail', async () => {
    const token = await login('ana@lojaqa.com');

    const { status, dados: pedido } = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: 1, quantidade: 2 }] }, token);
    expect(status).toBe(201);
    expect(pedido.total).toBe(119.8);

    const { dados: camiseta } = await chamar('GET', '/api/produtos/1');
    expect(camiseta.estoque).toBe(8); // começou com 10

    const { dados: emails } = await chamar('GET', '/api/emails');
    expect(emails).toContainEqual(expect.objectContaining({ para: 'ana@lojaqa.com', assunto: `Pedido #${pedido.id} confirmado` }));
  });

  test('pedido COM cupom também baixa o estoque', async () => {
    const token = await login('ana@lojaqa.com');

    const { status, dados: pedido } = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: 1, quantidade: 2 }], cupom: 'NATAL10' }, token);
    expect(status).toBe(201);
    expect(pedido.total).toBe(107.82);

    const { dados: camiseta } = await chamar('GET', '/api/produtos/1');
    expect(camiseta.estoque).toBe(8);
  });

  test('menor de idade não compra bebida alcoólica (422)', async () => {
    const token = await login('bruno@lojaqa.com');
    const { status, dados } = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: 3, quantidade: 1 }] }, token);
    expect(status).toBe(422);
    expect(dados.erro).toMatch(/menores de 18/);
  });

  test('estoque insuficiente devolve 409 e não cria pedido', async () => {
    const token = await login('ana@lojaqa.com');
    const { status } = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: 4, quantidade: 3 }] }, token);
    expect(status).toBe(409);

    const { dados: pedidos } = await chamar('GET', '/api/pedidos', null, token);
    expect(pedidos).toHaveLength(0);
  });
});
