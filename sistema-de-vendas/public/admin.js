// Variáveis globais
let usuarioAtual = null;
let produtos = [];
let vendas = [];
let usuarios = [];

// Verificar autenticação e carregar dados
async function inicializarAdmin() {
  try {
    const response = await fetch('/api/sessao');
    const data = await response.json();
    
    if (!data.autenticado) {
      window.location.href = 'login.html';
      return;
    }
    
    if (data.usuario.tipo !== 'admin') {
      window.location.href = 'vendedor.html';
      return;
    }
    
    usuarioAtual = data.usuario;
    document.getElementById('userName').textContent = usuarioAtual.nome;
    
    // Carregar dados iniciais
    await carregarDashboard();
    await carregarVendas();
    await carregarProdutos();
    await carregarUsuarios();
    
    // Configurar navegação
    configurarNavegacao();
  } catch (error) {
    console.error('Erro ao inicializar admin:', error);
  }
}

// Configurar navegação entre seções
function configurarNavegacao() {
  const links = document.querySelectorAll('.nav-link');
  
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Remover classe active de todos os links e seções
      links.forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
      
      // Adicionar classe active ao link clicado
      link.classList.add('active');
      
      // Mostrar a seção correspondente
      const target = link.getAttribute('data-target');
      document.getElementById(target).classList.add('active');
    });
  });
}

// Carregar dados do dashboard
async function carregarDashboard() {
  try {
    const [vendasRes, produtosRes, usuariosRes, relatoriosRes] = await Promise.all([
      fetch('/api/vendas'),
      fetch('/api/produtos'),
      fetch('/api/usuarios'),
      fetch('/api/relatorios/vendas')
    ]);
    
    if (!vendasRes.ok || !produtosRes.ok || !usuariosRes.ok || !relatoriosRes.ok) {
      throw new Error('Erro ao carregar dados do dashboard');
    }
    
    vendas = await vendasRes.json();
    produtos = await produtosRes.json();
    usuarios = await usuariosRes.json();
    const relatorios = await relatoriosRes.json();
    
    // Atualizar cards do dashboard
    document.getElementById('totalVendas').textContent = relatorios.totalVendas;
    document.getElementById('valorTotal').textContent = `MT ${relatorios.valorTotal.toFixed(2)}`;
    document.getElementById('totalProdutos').textContent = produtos.length;
    document.getElementById('totalUsuarios').textContent = usuarios.length;
    
    // Gerar gráficos simples (usando HTML básico)
    gerarGraficoProdutos(relatorios.porProduto);
    gerarGraficoVendedores(relatorios.porVendedor);
  } catch (error) {
    console.error('Erro ao carregar dashboard:', error);
  }
}

// Gerar gráfico de produtos (simples com HTML)
function gerarGraficoProdutos(dados) {
  const container = document.getElementById('chartProdutos');
  container.innerHTML = '';
  
  for (const [produto, info] of Object.entries(dados)) {
    const barHeight = (info.total / Math.max(...Object.values(dados).map(d => d.total))) * 100;
    
    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.innerHTML = `
      <div class="bar-label">${produto}</div>
      <div class="bar-container">
        <div class="bar" style="height: ${barHeight}%"></div>
      </div>
      <div class="bar-value">MT ${info.total.toFixed(2)}</div>
    `;
    
    container.appendChild(bar);
  }
}

// Gerar gráfico de vendedores (simples com HTML)
function gerarGraficoVendedores(dados) {
  const container = document.getElementById('chartVendedores');
  container.innerHTML = '';
  
  for (const [vendedor, info] of Object.entries(dados)) {
    const barHeight = (info.total / Math.max(...Object.values(dados).map(d => d.total))) * 100;
    
    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.innerHTML = `
      <div class="bar-label">${vendedor}</div>
      <div class="bar-container">
        <div class="bar" style="height: ${barHeight}%"></div>
      </div>
      <div class="bar-value">MT ${info.total.toFixed(2)}</div>
    `;
    
    container.appendChild(bar);
  }
}

// Carregar vendas
async function carregarVendas() {
  try {
    const response = await fetch('/api/vendas');
    if (!response.ok) throw new Error('Erro ao carregar vendas');
    
    vendas = await response.json();
    atualizarTabelaVendas();
  } catch (error) {
    console.error('Erro ao carregar vendas:', error);
  }
}

// Atualizar tabela de vendas
function atualizarTabelaVendas() {
  const tbody = document.getElementById('tabelaVendas');
  tbody.innerHTML = '';
  
  vendas.forEach(venda => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${venda.produto}</td>
      <td>${venda.quantidade}</td>
      <td>MT ${venda.preco.toFixed(2)}</td>
      <td>MT ${venda.total.toFixed(2)}</td>
      <td>${venda.vendedor}</td>
      <td>${venda.data}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Carregar produtos
async function carregarProdutos() {
  try {
    const response = await fetch('/api/produtos');
    if (!response.ok) throw new Error('Erro ao carregar produtos');
    
    produtos = await response.json();
    atualizarTabelaProdutos();
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
  }
}

// Atualizar tabela de produtos
function atualizarTabelaProdutos() {
  const tbody = document.getElementById('tabelaProdutos');
  tbody.innerHTML = '';
  
  produtos.forEach(produto => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${produto.nome}</td>
      <td>MT ${produto.preco.toFixed(2)}</td>
      <td>${produto.estoque}</td>
      <td>
        <button onclick="editarProduto(${produto.id})">Editar</button>
        <button onclick="excluirProduto(${produto.id})">Excluir</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Formulário de produto
document.getElementById('formProduto').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const id = document.getElementById('produtoId').value;
  const nome = document.getElementById('produtoNome').value;
  const preco = parseFloat(document.getElementById('produtoPreco').value);
  const estoque = parseInt(document.getElementById('produtoEstoque').value);
  
  try {
    let response;
    
    if (id) {
      // Editar produto existente
      response = await fetch(`/api/produtos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, preco, estoque })
      });
    } else {
      // Adicionar novo produto
      response = await fetch('/api/produtos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, preco, estoque })
      });
    }
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.erro || 'Erro ao salvar produto');
    }
    
    // Limpar formulário e recarregar produtos
    document.getElementById('formProduto').reset();
    document.getElementById('produtoId').value = '';
    document.getElementById('btnSalvarProduto').textContent = 'Adicionar Produto';
    document.getElementById('btnCancelarEdicao').style.display = 'none';
    
    await carregarProdutos();
    await carregarDashboard(); // Atualizar dashboard também
    
    alert('Produto salvo com sucesso!');
  } catch (error) {
    alert(error.message);
  }
});

// Editar produto
function editarProduto(id) {
  const produto = produtos.find(p => p.id === id);
  if (!produto) return;
  
  document.getElementById('produtoId').value = produto.id;
  document.getElementById('produtoNome').value = produto.nome;
  document.getElementById('produtoPreco').value = produto.preco;
  document.getElementById('produtoEstoque').value = produto.estoque;
  
  document.getElementById('btnSalvarProduto').textContent = 'Salvar Alterações';
  document.getElementById('btnCancelarEdicao').style.display = 'inline-block';
}

// Cancelar edição de produto
document.getElementById('btnCancelarEdicao').addEventListener('click', () => {
  document.getElementById('formProduto').reset();
  document.getElementById('produtoId').value = '';
  document.getElementById('btnSalvarProduto').textContent = 'Adicionar Produto';
  document.getElementById('btnCancelarEdicao').style.display = 'none';
});

// Excluir produto (simulação - em um sistema real, precisaria de confirmação e implementação no backend)
function excluirProduto(id) {
  if (confirm('Tem certeza que deseja excluir este produto?')) {
    alert('Funcionalidade de exclusão não implementada. Em um sistema real, isso removeria o produto.');
  }
}

// Carregar usuários
async function carregarUsuarios() {
  try {
    const response = await fetch('/api/usuarios');
    if (!response.ok) throw new Error('Erro ao carregar usuários');
    
    usuarios = await response.json();
    atualizarTabelaUsuarios();
  } catch (error) {
    console.error('Erro ao carregar usuários:', error);
  }
}

// Atualizar tabela de usuários
function atualizarTabelaUsuarios() {
  const tbody = document.getElementById('tabelaUsuarios');
  tbody.innerHTML = '';
  
  usuarios.forEach(usuario => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${usuario.nome}</td>
      <td>${usuario.email}</td>
      <td>${usuario.tipo}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Formulário de usuário
document.getElementById('formUsuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const nome = document.getElementById('usuarioNome').value;
  const email = document.getElementById('usuarioEmail').value;
  const senha = document.getElementById('usuarioSenha').value;
  const tipo = document.getElementById('usuarioTipo').value;
  
  try {
    const response = await fetch('/api/usuarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, email, senha, tipo })
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.erro || 'Erro ao criar usuário');
    }
    
    // Limpar formulário e recarregar usuários
    document.getElementById('formUsuario').reset();
    await carregarUsuarios();
    await carregarDashboard(); // Atualizar dashboard também
    
    alert('Usuário criado com sucesso!');
  } catch (error) {
    alert(error.message);
  }
});

// Gerar relatório de vendas
async function gerarRelatorioVendas() {
  try {
    const response = await fetch('/api/relatorios/vendas');
    if (!response.ok) throw new Error('Erro ao gerar relatório');
    
    const relatorio = await response.json();
    
    const container = document.getElementById('relatorioContainer');
    container.innerHTML = `
      <div class="relatorio">
        <h3>Relatório de Vendas</h3>
        <p><strong>Total de Vendas:</strong> ${relatorio.totalVendas}</p>
        <p><strong>Valor Total:</strong> MT ${relatorio.valorTotal.toFixed(2)}</p>
        
        <h4>Vendas por Produto</h4>
        <ul>
          ${Object.entries(relatorio.porProduto).map(([produto, info]) => `
            <li>${produto}: ${info.quantidade} unidades - MT ${info.total.toFixed(2)}</li>
          `).join('')}
        </ul>
        
        <h4>Vendas por Vendedor</h4>
        <ul>
          ${Object.entries(relatorio.porVendedor).map(([vendedor, info]) => `
            <li>${vendedor}: ${info.quantidade} unidades - MT ${info.total.toFixed(2)}</li>
          `).join('')}
        </ul>
      </div>
    `;
  } catch (error) {
    alert(error.message);
  }
}

// Inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', inicializarAdmin);