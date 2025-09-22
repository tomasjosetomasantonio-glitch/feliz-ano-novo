// Variáveis globais
let usuarioAtual = null;
let produtos = [];
let minhasVendas = [];
let produtoSelecionado = null;

// Verificar autenticação e carregar dados
async function inicializarVendedor() {
  try {
    const response = await fetch('/api/sessao');
    const data = await response.json();
    
    if (!data.autenticado) {
      window.location.href = 'login.html';
      return;
    }
    
    if (data.usuario.tipo !== 'vendedor') {
      window.location.href = 'admin.html';
      return;
    }
    
    usuarioAtual = data.usuario;
    document.getElementById('userName').textContent = usuarioAtual.nome;
    
    // Carregar dados iniciais
    await carregarProdutos();
    await carregarMinhasVendas();
    
    // Configurar eventos
    document.getElementById('produtoSelect').addEventListener('change', atualizarInfoProduto);
    document.getElementById('quantidade').addEventListener('input', calcularTotal);
  } catch (error) {
    console.error('Erro ao inicializar vendedor:', error);
  }
}

// Carregar produtos para o select
async function carregarProdutos() {
  try {
    const response = await fetch('/api/produtos');
    if (!response.ok) throw new Error('Erro ao carregar produtos');
    
    produtos = await response.json();
    popularSelectProdutos();
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
  }
}

// Popular select de produtos
function popularSelectProdutos() {
  const select = document.getElementById('produtoSelect');
  select.innerHTML = '<option value="">Selecione um produto</option>';
  
  produtos.forEach(produto => {
    const option = document.createElement('option');
    option.value = produto.id;
    option.textContent = `${produto.nome} - MT ${produto.preco.toFixed(2)} (Estoque: ${produto.estoque})`;
    option.dataset.preco = produto.preco;
    option.dataset.estoque = produto.estoque;
    select.appendChild(option);
  });
}

// Atualizar informações do produto selecionado
function atualizarInfoProduto() {
  const select = document.getElementById('produtoSelect');
  const produtoId = parseInt(select.value);
  
  if (!produtoId) {
    produtoSelecionado = null;
    document.getElementById('precoUnitario').textContent = 'MT 0.00';
    document.getElementById('estoqueDisponivel').textContent = '0';
    document.getElementById('quantidade').value = '';
    document.getElementById('quantidade').max = 0;
    document.getElementById('totalVenda').textContent = 'MT 0.00';
    return;
  }
  
  produtoSelecionado = produtos.find(p => p.id === produtoId);
  
  if (produtoSelecionado) {
    document.getElementById('precoUnitario').textContent = `MT ${produtoSelecionado.preco.toFixed(2)}`;
    document.getElementById('estoqueDisponivel').textContent = produtoSelecionado.estoque;
    document.getElementById('quantidade').max = produtoSelecionado.estoque;
    document.getElementById('quantidade').value = 1;
    calcularTotal();
  }
}

// Calcular total da venda
function calcularTotal() {
  if (!produtoSelecionado) return;
  
  const quantidade = parseInt(document.getElementById('quantidade').value) || 0;
  const total = quantidade * produtoSelecionado.preco;
  
  document.getElementById('totalVenda').textContent = `MT ${total.toFixed(2)}`;
}

// Formulário de venda
document.getElementById('formVenda').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!produtoSelecionado) {
    alert('Selecione um produto');
    return;
  }
  
  const quantidade = parseInt(document.getElementById('quantidade').value);
  
  if (quantidade > produtoSelecionado.estoque) {
    alert('Quantidade solicitada maior que o estoque disponível');
    return;
  }
  
  try {
    const response = await fetch('/api/vendas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        produtoId: produtoSelecionado.id, 
        quantidade 
      })
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.erro || 'Erro ao registrar venda');
    }
    
    // Limpar formulário e recarregar dados
    document.getElementById('formVenda').reset();
    produtoSelecionado = null;
    document.getElementById('precoUnitario').textContent = 'MT 0.00';
    document.getElementById('estoqueDisponivel').textContent = '0';
    document.getElementById('totalVenda').textContent = 'MT 0.00';
    
    await carregarProdutos(); // Recarregar produtos para atualizar estoque
    await carregarMinhasVendas();
    
    alert('Venda registrada com sucesso!');
  } catch (error) {
    alert(error.message);
  }
});

// Carregar vendas do vendedor
async function carregarMinhasVendas() {
  try {
    const response = await fetch('/api/vendas');
    if (!response.ok) throw new Error('Erro ao carregar vendas');
    
    minhasVendas = await response.json();
    atualizarTabelaMinhasVendas();
  } catch (error) {
    console.error('Erro ao carregar vendas:', error);
  }
}

// Atualizar tabela de vendas do vendedor
function atualizarTabelaMinhasVendas() {
  const tbody = document.getElementById('minhasVendas');
  tbody.innerHTML = '';
  
  if (minhasVendas.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="5">Nenhuma venda registrada</td>';
    tbody.appendChild(tr);
    return;
  }
  
  minhasVendas.forEach(venda => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${venda.produto}</td>
      <td>${venda.quantidade}</td>
      <td>MT ${venda.preco.toFixed(2)}</td>
      <td>MT ${venda.total.toFixed(2)}</td>
      <td>${venda.data}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', inicializarVendedor);