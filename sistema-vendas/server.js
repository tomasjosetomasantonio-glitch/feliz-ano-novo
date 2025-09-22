const express = require("express");
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = 3000;

// Caminhos dos arquivos JSON
const vendasFile = path.join(__dirname, "db", "vendas.json");
const usuariosFile = path.join(__dirname, "db", "usuarios.json");
const produtosFile = path.join(__dirname, "db", "produtos.json");

// Middlewares
app.use(bodyParser.json());
app.use(express.static("public"));
app.use(session({
  secret: 'segredo-sistema-vendas',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

// Funções para ler e salvar dados
function lerDados(arquivo) {
  if (!fs.existsSync(arquivo)) return [];
  return JSON.parse(fs.readFileSync(arquivo));
}

function salvarDados(arquivo, dados) {
  fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2));
}

// Middleware de autenticação
function requireAuth(req, res, next) {
  if (req.session.user) {
    next();
  } else {
    res.status(401).json({ erro: "Não autenticado" });
  }
}

// Rota de login
app.post("/api/login", (req, res) => {
  const { email, senha } = req.body;
  const usuarios = lerDados(usuariosFile);
  
  const usuario = usuarios.find(u => u.email === email);
  if (!usuario) {
    return res.status(401).json({ erro: "Credenciais inválidas" });
  }
  
  if (!bcrypt.compareSync(senha, usuario.senha)) {
    return res.status(401).json({ erro: "Credenciais inválidas" });
  }
  
  req.session.user = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    tipo: usuario.tipo
  };
  
  res.json({ 
    mensagem: "Login realizado com sucesso", 
    usuario: req.session.user 
  });
});

// Rota de logout
app.post("/api/logout", (req, res) => {
  req.session.destroy();
  res.json({ mensagem: "Logout realizado com sucesso" });
});

// Rota para verificar sessão
app.get("/api/sessao", (req, res) => {
  if (req.session.user) {
    res.json({ autenticado: true, usuario: req.session.user });
  } else {
    res.json({ autenticado: false });
  }
});

// Rotas para vendas (apenas vendedores e admins)
app.get("/api/vendas", requireAuth, (req, res) => {
  const vendas = lerDados(vendasFile);
  
  // Vendedores só veem suas próprias vendas
  if (req.session.user.tipo === 'vendedor') {
    const vendasFiltradas = vendas.filter(v => v.vendedorId === req.session.user.id);
    res.json(vendasFiltradas);
  } else {
    res.json(vendas);
  }
});

app.post("/api/vendas", requireAuth, (req, res) => {
  const { produtoId, quantidade } = req.body;
  const produtos = lerDados(produtosFile);
  const produto = produtos.find(p => p.id === produtoId);
  
  if (!produto) {
    return res.status(400).json({ erro: "Produto não encontrado" });
  }
  
  if (quantidade > produto.estoque) {
    return res.status(400).json({ erro: "Estoque insuficiente" });
  }
  
  const vendas = lerDados(vendasFile);
  const novaVenda = {
    id: Date.now(),
    produtoId: produto.id,
    produto: produto.nome,
    quantidade,
    preco: produto.preco,
    total: quantidade * produto.preco,
    vendedorId: req.session.user.id,
    vendedor: req.session.user.nome,
    data: new Date().toLocaleString()
  };
  
  // Atualizar estoque
  produto.estoque -= quantidade;
  salvarDados(produtosFile, produtos);
  
  vendas.push(novaVenda);
  salvarDados(vendasFile, vendas);
  
  res.json({ mensagem: "Venda registrada com sucesso!", venda: novaVenda });
});

// Rotas para produtos (apenas admins)
app.get("/api/produtos", requireAuth, (req, res) => {
  const produtos = lerDados(produtosFile);
  res.json(produtos);
});

app.post("/api/produtos", requireAuth, (req, res) => {
  if (req.session.user.tipo !== 'admin') {
    return res.status(403).json({ erro: "Acesso negado" });
  }
  
  const { nome, preco, estoque } = req.body;
  const produtos = lerDados(produtosFile);
  
  const novoProduto = {
    id: Date.now(),
    nome,
    preco: parseFloat(preco),
    estoque: parseInt(estoque)
  };
  
  produtos.push(novoProduto);
  salvarDados(produtosFile, produtos);
  
  res.json({ mensagem: "Produto adicionado com sucesso!", produto: novoProduto });
});

app.put("/api/produtos/:id", requireAuth, (req, res) => {
  if (req.session.user.tipo !== 'admin') {
    return res.status(403).json({ erro: "Acesso negado" });
  }
  
  const { id } = req.params;
  const { nome, preco, estoque } = req.body;
  const produtos = lerDados(produtosFile);
  
  const produtoIndex = produtos.findIndex(p => p.id === parseInt(id));
  if (produtoIndex === -1) {
    return res.status(404).json({ erro: "Produto não encontrado" });
  }
  
  produtos[produtoIndex] = {
    ...produtos[produtoIndex],
    nome,
    preco: parseFloat(preco),
    estoque: parseInt(estoque)
  };
  
  salvarDados(produtosFile, produtos);
  res.json({ mensagem: "Produto atualizado com sucesso!", produto: produtos[produtoIndex] });
});

// Rotas para usuários (apenas admins)
app.get("/api/usuarios", requireAuth, (req, res) => {
  if (req.session.user.tipo !== 'admin') {
    return res.status(403).json({ erro: "Acesso negado" });
  }
  
  const usuarios = lerDados(usuariosFile);
  // Não retornar as senhas
  const usuariosSemSenha = usuarios.map(u => {
    const { senha, ...usuarioSemSenha } = u;
    return usuarioSemSenha;
  });
  
  res.json(usuariosSemSenha);
});

app.post("/api/usuarios", requireAuth, (req, res) => {
  if (req.session.user.tipo !== 'admin') {
    return res.status(403).json({ erro: "Acesso negado" });
  }
  
  const { nome, email, senha, tipo } = req.body;
  const usuarios = lerDados(usuariosFile);
  
  if (usuarios.find(u => u.email === email)) {
    return res.status(400).json({ erro: "Email já cadastrado" });
  }
  
  const novoUsuario = {
    id: Date.now(),
    nome,
    email,
    senha: bcrypt.hashSync(senha, 10),
    tipo
  };
  
  usuarios.push(novoUsuario);
  salvarDados(usuariosFile, usuarios);
  
  // Não retornar a senha
  const { senha: _, ...usuarioSemSenha } = novoUsuario;
  
  res.json({ mensagem: "Usuário criado com sucesso!", usuario: usuarioSemSenha });
});

// Rota para relatórios (apenas admins)
app.get("/api/relatorios/vendas", requireAuth, (req, res) => {
  if (req.session.user.tipo !== 'admin') {
    return res.status(403).json({ erro: "Acesso negado" });
  }
  
  const vendas = lerDados(vendasFile);
  
  // Agrupar vendas por produto
  const vendasPorProduto = {};
  vendas.forEach(venda => {
    if (!vendasPorProduto[venda.produto]) {
      vendasPorProduto[venda.produto] = {
        quantidade: 0,
        total: 0
      };
    }
    
    vendasPorProduto[venda.produto].quantidade += venda.quantidade;
    vendasPorProduto[venda.produto].total += venda.total;
  });
  
  // Agrupar vendas por vendedor
  const vendasPorVendedor = {};
  vendas.forEach(venda => {
    if (!vendasPorVendedor[venda.vendedor]) {
      vendasPorVendedor[venda.vendedor] = {
        quantidade: 0,
        total: 0
      };
    }
    
    vendasPorVendedor[venda.vendedor].quantidade += venda.quantidade;
    vendasPorVendedor[venda.vendedor].total += venda.total;
  });
  
  res.json({
    totalVendas: vendas.length,
    valorTotal: vendas.reduce((acc, v) => acc + v.total, 0),
    porProduto: vendasPorProduto,
    porVendedor: vendasPorVendedor
  });
});

// Inicializar dados padrão se os arquivos não existirem
function inicializarDados() {
  if (!fs.existsSync(usuariosFile)) {
    const usuarios = [
      {
        id: 1,
        nome: "Administrador",
        email: "admin@email.com",
        senha: bcrypt.hashSync("admin123", 10),
        tipo: "admin"
      },
      {
        id: 2,
        nome: "Vendedor Teste",
        email: "vendedor@email.com",
        senha: bcrypt.hashSync("vendedor123", 10),
        tipo: "vendedor"
      }
    ];
    salvarDados(usuariosFile, usuarios);
  }
  
  if (!fs.existsSync(produtosFile)) {
    const produtos = [
      { id: 1, nome: "Produto A", preco: 10.50, estoque: 100 },
      { id: 2, nome: "Produto B", preco: 25.00, estoque: 50 },
      { id: 3, nome: "Produto C", preco: 5.75, estoque: 200 }
    ];
    salvarDados(produtosFile, produtos);
  }
  
  if (!fs.existsSync(vendasFile)) {
    salvarDados(vendasFile, []);
  }
}

// Iniciar servidor
app.listen(PORT, () => {
  inicializarDados();
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});