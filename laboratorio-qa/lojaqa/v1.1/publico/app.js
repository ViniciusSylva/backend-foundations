// Tela da LojaQA (versão 1.1) — JavaScript puro, sem framework.
const estado = { token: sessionStorage.getItem('token'), usuario: JSON.parse(sessionStorage.getItem('usuario') || 'null'), produtos: [], carrinho: [], produtoComentado: null };

const $ = (seletor) => document.querySelector(seletor);
const reais = (valor) => 'R$ ' + Number(valor).toFixed(2).replace('.', ',');

async function api(metodo, caminho, corpo) {
  const resposta = await fetch(caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(estado.token ? { Authorization: 'Bearer ' + estado.token } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await resposta.json().catch(() => ({}));
  return { status: resposta.status, dados };
}

// ---------------- Login ----------------
async function entrar() {
  $('#mensagem-erro').textContent = '';
  const { status, dados } = await api('POST', '/api/login', { email: $('#email').value, senha: $('#senha').value });
  if (status !== 200) {
    $('#mensagem-erro').textContent = dados.erro || 'Não foi possível entrar';
    return;
  }
  estado.token = dados.token;
  estado.usuario = dados.usuario;
  sessionStorage.setItem('token', dados.token);
  sessionStorage.setItem('usuario', JSON.stringify(dados.usuario));
  mostrarLoja();
}

function sair() {
  sessionStorage.clear();
  location.reload();
}

// ---------------- Loja ----------------
async function mostrarLoja() {
  $('#tela-login').classList.add('oculto');
  $('#tela-loja').classList.remove('oculto');
  $('#nome-usuario').textContent = estado.usuario.nome;
  await carregarProdutos();
  await carregarPedidos();
}

async function carregarProdutos() {
  const busca = encodeURIComponent($('#busca').value || '');
  const { dados } = await api('GET', '/api/produtos?busca=' + busca);
  estado.produtos = dados;
  const lista = $('#lista-produtos');
  lista.innerHTML = '';
  for (const p of dados) {
    const li = document.createElement('li');
    li.className = 'produto';
    li.innerHTML = `<span class="nome-produto">${p.nome}</span> <span class="preco">${reais(p.preco)}</span> <small>estoque: ${p.estoque}</small>
      <button class="btn btn-azul" data-testid="adicionar-${p.id}">Adicionar</button>
      <button class="btn" data-testid="comentarios-${p.id}">Comentários</button>`;
    li.querySelector(`[data-testid="adicionar-${p.id}"]`).onclick = () => adicionarAoCarrinho(p);
    li.querySelector(`[data-testid="comentarios-${p.id}"]`).onclick = () => abrirComentarios(p);
    lista.appendChild(li);
  }
}

function adicionarAoCarrinho(produto) {
  const item = estado.carrinho.find((i) => i.produtoId === produto.id);
  if (item) item.quantidade++;
  else estado.carrinho.push({ produtoId: produto.id, nome: produto.nome, preco: Number(produto.preco), quantidade: 1 });
  desenharCarrinho();
}

function desenharCarrinho() {
  const lista = $('#carrinho');
  lista.innerHTML = '';
  for (const item of estado.carrinho) {
    const li = document.createElement('li');
    li.className = 'item-carrinho';
    li.innerHTML = `<span>${item.nome}</span> <input type="number" min="1" value="${item.quantidade}" class="quantidade"> <span>${reais(item.preco * item.quantidade)}</span>`;
    li.querySelector('input').onchange = (e) => { item.quantidade = Number(e.target.value); desenharCarrinho(); };
    lista.appendChild(li);
  }
  const subtotal = estado.carrinho.reduce((s, i) => s + i.preco * i.quantidade, 0);
  $('#subtotal').textContent = reais(subtotal);
}

async function finalizarCompra() {
  const mensagem = $('#mensagem-pedido');
  mensagem.className = '';
  if (estado.carrinho.length === 0) {
    mensagem.textContent = 'Seu carrinho está vazio';
    return;
  }
  // Validação feita SÓ na tela
  if (estado.carrinho.some((i) => !(i.quantidade >= 1))) {
    mensagem.textContent = 'Quantidade inválida';
    mensagem.className = 'erro';
    return;
  }
  const corpo = { itens: estado.carrinho.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade })) };
  if ($('#cupom').value.trim()) corpo.cupom = $('#cupom').value.trim();

  const botao = $('#btn-finalizar');
  botao.disabled = true; // impede o segundo clique enquanto o primeiro não termina
  const { status, dados } = await api('POST', '/api/pedidos', corpo).finally(() => { botao.disabled = false; });
  if (status === 201) {
    mensagem.textContent = `Pedido #${dados.id} confirmado! Total: ${reais(dados.total)}`;
    mensagem.className = 'sucesso';
    estado.carrinho = [];
    desenharCarrinho();
    await carregarProdutos();
    await carregarPedidos();
  } else {
    mensagem.textContent = dados.erro || 'Erro ao finalizar a compra';
    mensagem.className = 'erro';
  }
}

async function carregarPedidos() {
  const { dados } = await api('GET', '/api/pedidos');
  const lista = $('#meus-pedidos');
  lista.innerHTML = '';
  for (const p of dados) {
    const li = document.createElement('li');
    li.textContent = `#${p.id} — ${p.itens.length} item(ns) — ${reais(p.total)} — ${p.status}`;
    lista.appendChild(li);
  }
}

// ---------------- Comentários ----------------
async function abrirComentarios(produto) {
  estado.produtoComentado = produto;
  $('#produto-comentado').textContent = produto.nome;
  const { dados } = await api('GET', `/api/produtos/${produto.id}/comentarios`);
  const lista = $('#lista-comentarios');
  lista.innerHTML = '';
  for (const c of dados) {
    const li = document.createElement('li');
    li.className = 'comentario';
    const autor = document.createElement('strong');
    autor.textContent = c.autor + ': ';
    li.appendChild(autor);
    li.appendChild(document.createTextNode(c.texto)); // texto puro: <script> vira texto, não código
    lista.appendChild(li);
  }
}

async function comentar() {
  if (!estado.produtoComentado) return alert('Escolha um produto em "Comentários"');
  await api('POST', `/api/produtos/${estado.produtoComentado.id}/comentarios`, { texto: $('#texto-comentario').value });
  $('#texto-comentario').value = '';
  abrirComentarios(estado.produtoComentado);
}

// ---------------- Inicialização ----------------
$('#btn-entrar').onclick = entrar;
$('#senha').onkeydown = (e) => { if (e.key === 'Enter') entrar(); };
$('#btn-sair').onclick = sair;
$('#btn-finalizar').onclick = finalizarCompra;
$('#btn-comentar').onclick = comentar;
$('#busca').oninput = carregarProdutos;

api('GET', '/api/saude').then(({ dados }) => {
  $('#faixa-ambiente').textContent = `Ambiente: ${dados.ambiente} · versão ${dados.versao}`;
});
if (estado.token && estado.usuario) mostrarLoja();
