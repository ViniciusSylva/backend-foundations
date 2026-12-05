'use strict';
/**
 * LojaQA — servidor de estudo (versão 1.1)
 *
 * Uma loja virtual pequena, feita SÓ para praticar testes. Não precisa instalar
 * nada além do Node.js (versão 18 ou mais nova): não usa banco, os dados ficam
 * na memória e voltam ao estado inicial a cada reinício (ou em POST /api/reset).
 *
 * Como subir:   node lojaqa/v1.1/servidor.js
 * Outra porta:  node lojaqa/v1.1/servidor.js --porta 3001 --ambiente QA
 *
 * Versão 1.1 = a 1.0 com as correções dos defeitos reportados pelo QA.
 * Compare as duas pastas (é o "Pull Request" da correção) e rode a regressão:
 * nem toda correção sai sem efeito colateral.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const regras = require('./regras');

const VERSAO = '1.1';

function argumento(nome, padrao) {
  const i = process.argv.indexOf('--' + nome);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}
const PORTA = Number(argumento('porta', 3000));
const AMBIENTE = String(argumento('ambiente', 'LOCAL')).toUpperCase();

// ---------------------------------------------------------------------------
// "Banco de dados" em memória
// ---------------------------------------------------------------------------
function hash(senha) {
  return crypto.createHash('sha256').update(senha).digest('hex');
}

function dataHaAnos(anos) {
  const hoje = new Date();
  const ano = hoje.getFullYear() - anos;
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

let db;
function novoBanco() {
  db = {
    usuarios: [
      { id: 1, nome: 'Ana Souza', email: 'ana@lojaqa.com', senhaHash: hash('123456'), nascimento: '1990-05-10', perfil: 'cliente' },
      { id: 2, nome: 'Bruno Lima', email: 'bruno@lojaqa.com', senhaHash: hash('123456'), nascimento: dataHaAnos(16), perfil: 'cliente' },
      // Carla faz 18 anos HOJE (a data é calculada quando o servidor sobe)
      { id: 3, nome: 'Carla Dias', email: 'carla@lojaqa.com', senhaHash: hash('123456'), nascimento: dataHaAnos(18), perfil: 'cliente' },
      { id: 4, nome: 'Admin da Loja', email: 'admin@lojaqa.com', senhaHash: hash('admin123'), nascimento: '1985-01-20', perfil: 'admin' },
    ],
    produtos: [
      { id: 1, nome: 'Camiseta Básica', preco: 59.9, estoque: 10, alcoolico: false, pesoKg: 0.3 },
      { id: 2, nome: 'Caneca Personalizada', preco: 29.9, estoque: 5, alcoolico: false, pesoKg: 0.5 },
      { id: 3, nome: 'Vinho Tinto Seco', preco: 89.9, estoque: 3, alcoolico: true, pesoKg: 1.2 },
      { id: 4, nome: 'Fone Bluetooth', preco: 199.9, estoque: 2, alcoolico: false, pesoKg: 0.4 },
    ],
    pedidos: [],
    comentarios: [],
    emails: [],
    tokens: {},
    tentativasLogin: {},
    proximoId: { produto: 5, pedido: 1001, comentario: 1 },
  };
}
novoBanco();

// ---------------------------------------------------------------------------
// Utilitários HTTP
// ---------------------------------------------------------------------------
function responderJson(res, status, corpo) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(corpo, null, 2));
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = '';
    req.on('data', (parte) => { dados += parte; });
    req.on('end', () => resolve(dados));
    req.on('error', reject);
  });
}

async function lerJson(req) {
  const texto = await lerCorpo(req);
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch (e) {
    const erro = new Error('JSON inválido no corpo da requisição');
    erro.status = 400;
    throw erro;
  }
}

function usuarioLogado(req) {
  const cabecalho = req.headers.authorization || '';
  const token = cabecalho.replace(/^Bearer\s+/i, '');
  const id = db.tokens[token];
  return db.usuarios.find((u) => u.id === id) || null;
}

function exigirLogin(req, res) {
  const usuario = usuarioLogado(req);
  if (!usuario) {
    responderJson(res, 401, { erro: 'Faça login: envie o cabeçalho Authorization: Bearer <token>' });
    return null;
  }
  return usuario;
}

function enviarEmail(para, assunto, corpo) {
  // No ambiente de testes o e-mail NÃO sai de verdade: vai para uma caixa falsa
  // (um "mock"/"sandbox" do serviço de e-mail), consultada em GET /api/emails.
  db.emails.push({ para, assunto, corpo, data: new Date().toISOString() });
}

// ---------------------------------------------------------------------------
// Rotas da API REST
// ---------------------------------------------------------------------------
async function rotasApi(req, res, url) {
  const metodo = req.method;
  const caminho = url.pathname;
  let m;

  if (metodo === 'GET' && caminho === '/api/saude') {
    return responderJson(res, 200, { status: 'ok', versao: VERSAO, ambiente: AMBIENTE, horario: new Date().toISOString() });
  }

  if (metodo === 'POST' && caminho === '/api/reset') {
    if (AMBIENTE === 'PRODUCAO') return responderJson(res, 403, { erro: 'Reset proibido em produção' });
    novoBanco();
    return responderJson(res, 200, { mensagem: 'Dados de teste restaurados' });
  }

  if (metodo === 'POST' && caminho === '/api/login') {
    const corpo = await lerJson(req);
    if (!corpo.email || !corpo.senha) return responderJson(res, 400, { erro: 'Informe e-mail e senha' });
    const email = String(corpo.email).toLowerCase();
    const agora = Date.now();
    const recentes = (db.tentativasLogin[email] || []).filter((t) => agora - t < 60000);
    if (recentes.length >= 5) {
      return responderJson(res, 429, { erro: 'Muitas tentativas. Aguarde 1 minuto e tente de novo.' });
    }
    const usuario = db.usuarios.find((u) => u.email === email);
    if (!usuario || usuario.senhaHash !== hash(String(corpo.senha))) {
      db.tentativasLogin[email] = [...recentes, agora];
      return responderJson(res, 401, { erro: 'E-mail ou senha inválidos' });
    }
    db.tentativasLogin[email] = [];
    const token = crypto.randomUUID();
    db.tokens[token] = usuario.id;
    const { senhaHash, ...dadosPublicos } = usuario;
    return responderJson(res, 200, { token, usuario: dadosPublicos });
  }

  if (metodo === 'GET' && caminho === '/api/produtos') {
    const busca = (url.searchParams.get('busca') || '').toLowerCase();
    const lista = db.produtos.filter((p) => p.nome.toLowerCase().includes(busca));
    return responderJson(res, 200, lista);
  }

  if (metodo === 'POST' && caminho === '/api/produtos') {
    const usuario = exigirLogin(req, res);
    if (!usuario) return;
    if (usuario.perfil !== 'admin') return responderJson(res, 403, { erro: 'Apenas administradores cadastram produtos' });
    const corpo = await lerJson(req);
    if (!corpo.nome || typeof corpo.preco !== 'number' || corpo.preco <= 0) {
      return responderJson(res, 400, { erro: 'Informe nome e um preço numérico maior que zero' });
    }
    const produto = {
      id: db.proximoId.produto++,
      nome: String(corpo.nome),
      preco: corpo.preco,
      estoque: Number.isInteger(corpo.estoque) ? corpo.estoque : 0,
      alcoolico: Boolean(corpo.alcoolico),
      pesoKg: Number(corpo.pesoKg) || 0.5,
    };
    db.produtos.push(produto);
    return responderJson(res, 201, produto);
  }

  if ((m = caminho.match(/^\/api\/produtos\/(\d+)$/)) && metodo === 'GET') {
    const produto = db.produtos.find((p) => p.id === Number(m[1]));
    if (!produto) return responderJson(res, 404, { erro: 'Produto não encontrado' });
    return responderJson(res, 200, produto);
  }

  if ((m = caminho.match(/^\/api\/produtos\/(\d+)\/comentarios$/))) {
    const produtoId = Number(m[1]);
    if (!db.produtos.some((p) => p.id === produtoId)) return responderJson(res, 404, { erro: 'Produto não encontrado' });
    if (metodo === 'GET') {
      return responderJson(res, 200, db.comentarios.filter((c) => c.produtoId === produtoId));
    }
    if (metodo === 'POST') {
      const usuario = exigirLogin(req, res);
      if (!usuario) return;
      const corpo = await lerJson(req);
      if (!corpo.texto || !String(corpo.texto).trim()) return responderJson(res, 400, { erro: 'Escreva o comentário' });
      const comentario = { id: db.proximoId.comentario++, produtoId, autor: usuario.nome, texto: String(corpo.texto), data: new Date().toISOString() };
      db.comentarios.push(comentario);
      return responderJson(res, 201, comentario);
    }
  }

  if (metodo === 'POST' && caminho === '/api/cupons/validar') {
    const corpo = await lerJson(req);
    const subtotal = Number(corpo.subtotal) || 0;
    const resultado = regras.aplicarCupom(subtotal, corpo.codigo);
    return responderJson(res, 200, { codigo: String(corpo.codigo || '').toUpperCase(), subtotal, ...resultado });
  }

  if (caminho === '/api/pedidos' && metodo === 'GET') {
    const usuario = exigirLogin(req, res);
    if (!usuario) return;
    return responderJson(res, 200, db.pedidos.filter((p) => p.usuarioId === usuario.id));
  }

  if (caminho === '/api/pedidos' && metodo === 'POST') {
    const usuario = exigirLogin(req, res);
    if (!usuario) return;
    const corpo = await lerJson(req);
    if (!Array.isArray(corpo.itens) || corpo.itens.length === 0) {
      return responderJson(res, 400, { erro: 'Envie ao menos um item: { "itens": [ { "produtoId": 1, "quantidade": 1 } ] }' });
    }

    const itens = [];
    for (const item of corpo.itens) {
      const produto = db.produtos.find((p) => p.id === Number(item.produtoId));
      if (!produto) return responderJson(res, 400, { erro: `Produto ${item.produtoId} não encontrado` });
      const quantidade = Number(item.quantidade);
      if (!Number.isInteger(quantidade) || quantidade < 1) {
        return responderJson(res, 400, { erro: 'A quantidade deve ser um número inteiro maior que zero' });
      }
      if (quantidade > produto.estoque) {
        return responderJson(res, 409, { erro: `Estoque insuficiente para ${produto.nome}` });
      }
      if (produto.alcoolico && !regras.podeComprarAlcool(usuario.nascimento)) {
        return responderJson(res, 422, { erro: 'Venda de bebida alcoólica proibida para menores de 18 anos' });
      }
      itens.push({ produtoId: produto.id, nome: produto.nome, preco: Number(produto.preco), quantidade });
    }

    const subtotal = regras.calcularSubtotal(itens);
    const { desconto, total } = regras.aplicarCupom(subtotal, corpo.cupom);

    const pedido = {
      id: db.proximoId.pedido++,
      usuarioId: usuario.id,
      itens,
      subtotal,
      desconto,
      total,
      cupom: corpo.cupom ? String(corpo.cupom).toUpperCase() : null,
      status: 'CONFIRMADO',
      data: new Date().toISOString(),
    };
    db.pedidos.push(pedido);

    for (const item of itens) {
      db.produtos.find((p) => p.id === item.produtoId).estoque -= item.quantidade;
    }
    enviarEmail(usuario.email, `Pedido #${pedido.id} confirmado`, `Total: R$ ${total.toFixed(2)}`);
    return responderJson(res, 201, pedido);
  }

  if ((m = caminho.match(/^\/api\/pedidos\/(\d+)$/)) && metodo === 'GET') {
    const usuario = exigirLogin(req, res);
    if (!usuario) return;
    const pedido = db.pedidos.find((p) => p.id === Number(m[1]));
    if (!pedido) return responderJson(res, 404, { erro: 'Pedido não encontrado' });
    if (pedido.usuarioId !== usuario.id && usuario.perfil !== 'admin') {
      return responderJson(res, 403, { erro: 'Você não tem acesso a este pedido' });
    }
    return responderJson(res, 200, pedido);
  }

  if (metodo === 'GET' && caminho === '/api/relatorio-vendas') {
    const usuario = exigirLogin(req, res);
    if (!usuario) return;
    // v1.1: a consulta pesada foi trocada por um cálculo direto (equivale a criar o índice)
    const porProduto = db.produtos.map((p) => ({
      produto: p.nome,
      unidades: db.pedidos.reduce((s, ped) => s + ped.itens.filter((i) => i.produtoId === p.id).reduce((a, i) => a + i.quantidade, 0), 0),
    }));
    const faturamento = regras.arredondar(db.pedidos.reduce((s, p) => s + p.total, 0));
    return responderJson(res, 200, { pedidos: db.pedidos.length, faturamento, porProduto });
  }

  if (metodo === 'GET' && caminho === '/api/emails') {
    return responderJson(res, 200, db.emails);
  }

  return responderJson(res, 404, { erro: `Rota não encontrada: ${metodo} ${caminho}` });
}

// ---------------------------------------------------------------------------
// WebService SOAP de frete
// ---------------------------------------------------------------------------
function envelope(corpoXml) {
  return '<?xml version="1.0" encoding="utf-8"?>\n' +
    '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:fr="http://lojaqa.local/frete">\n' +
    '  <soap:Body>\n' + corpoXml + '\n  </soap:Body>\n</soap:Envelope>\n';
}

function soapFault(res, codigo, mensagem) {
  res.writeHead(500, { 'Content-Type': 'text/xml; charset=utf-8' });
  res.end(envelope(
    '    <soap:Fault>\n' +
    `      <faultcode>soap:${codigo}</faultcode>\n` +
    `      <faultstring>${mensagem}</faultstring>\n` +
    '    </soap:Fault>'));
}

function valorDaTag(xml, tag) {
  const achou = xml.match(new RegExp(`<(?:\\w+:)?${tag}>([^<]*)</(?:\\w+:)?${tag}>`));
  return achou ? achou[1].trim() : null;
}

async function rotasSoap(req, res, url) {
  if (req.method === 'GET' && url.searchParams.has('wsdl')) {
    const wsdl = fs.readFileSync(path.join(__dirname, 'frete.wsdl'), 'utf8').replace(/__ENDERECO__/g, `http://localhost:${PORTA}/soap/frete`);
    res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' });
    return res.end(wsdl);
  }
  if (req.method !== 'POST') return soapFault(res, 'Client', 'Use POST com um envelope SOAP (ou GET ?wsdl para o contrato)');

  const xml = await lerCorpo(req);
  if (!/<(?:\w+:)?Envelope[\s>]/.test(xml)) return soapFault(res, 'Client', 'Envelope SOAP ausente ou malformado');
  if (!/<(?:\w+:)?CalcularFrete[\s>]/.test(xml)) return soapFault(res, 'Client', 'Operação desconhecida. Operação disponível: CalcularFrete');

  const cep = valorDaTag(xml, 'cep');
  const peso = valorDaTag(xml, 'pesoKg');
  if (cep === null || peso === null) return soapFault(res, 'Client', 'Campos obrigatórios: cep e pesoKg');

  try {
    const frete = regras.calcularFrete(cep, peso);
    res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' });
    return res.end(envelope(
      '    <fr:CalcularFreteResponse>\n' +
      `      <fr:valor>${frete.valor.toFixed(2)}</fr:valor>\n` +
      `      <fr:prazoDias>${frete.prazoDias}</fr:prazoDias>\n` +
      `      <fr:regiao>${frete.regiao}</fr:regiao>\n` +
      '    </fr:CalcularFreteResponse>'));
  } catch (e) {
    return soapFault(res, e.status ? 'Client' : 'Server', e.message);
  }
}

// ---------------------------------------------------------------------------
// Arquivos da tela (front-end)
// ---------------------------------------------------------------------------
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function arquivoEstatico(res, caminho) {
  const nome = caminho === '/' ? 'index.html' : caminho.slice(1);
  const arquivo = path.join(__dirname, 'publico', path.normalize(nome).replace(/^(\.\.[/\\])+/, ''));
  if (!arquivo.startsWith(path.join(__dirname, 'publico')) || !fs.existsSync(arquivo)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Não encontrado');
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream' });
  return res.end(fs.readFileSync(arquivo));
}

// ---------------------------------------------------------------------------
// Servidor
// ---------------------------------------------------------------------------
const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const inicio = Date.now();
  res.on('finish', () => console.log(`${new Date().toISOString()} ${req.method} ${url.pathname} -> ${res.statusCode} (${Date.now() - inicio} ms)`));
  try {
    if (url.pathname.startsWith('/api/')) return await rotasApi(req, res, url);
    if (url.pathname === '/soap/frete') return await rotasSoap(req, res, url);
    return arquivoEstatico(res, url.pathname);
  } catch (e) {
    if (e.status) return responderJson(res, e.status, { erro: e.message });
    console.error(e); // o detalhe fica no log do servidor, nunca na resposta
    return responderJson(res, 500, { erro: 'Erro interno. Tente novamente mais tarde.' });
  }
});

servidor.listen(PORTA, () => {
  console.log(`LojaQA v${VERSAO} [${AMBIENTE}] no ar: http://localhost:${PORTA}`);
  console.log(`WSDL do frete: http://localhost:${PORTA}/soap/frete?wsdl`);
});
