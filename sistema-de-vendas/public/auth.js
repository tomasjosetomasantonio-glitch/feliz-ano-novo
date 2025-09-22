// Verificar se o usuário já está logado
async function verificarAutenticacao() {
  try {
    const response = await fetch('/api/sessao');
    const data = await response.json();
    
    if (data.autenticado) {
      // Redirecionar para a página apropriada baseada no tipo de usuário
      if (data.usuario.tipo === 'admin') {
        window.location.href = 'admin.html';
      } else {
        window.location.href = 'vendedor.html';
      }
    }
  } catch (error) {
    console.error('Erro ao verificar autenticação:', error);
  }
}

// Função de login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;
  
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, senha })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      // Redirecionar para a página apropriada
      if (data.usuario.tipo === 'admin') {
        window.location.href = 'admin.html';
      } else {
        window.location.href = 'vendedor.html';
      }
    } else {
      document.getElementById('mensagem').textContent = data.erro;
      document.getElementById('mensagem').className = 'mensagem erro';
    }
  } catch (error) {
    document.getElementById('mensagem').textContent = 'Erro de conexão';
    document.getElementById('mensagem').className = 'mensagem erro';
  }
});

// Função de logout
async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = 'login.html';
  } catch (error) {
    console.error('Erro ao fazer logout:', error);
  }
}

// Verificar autenticação ao carregar a página
if (window.location.pathname.endsWith('login.html')) {
  verificarAutenticacao();
}