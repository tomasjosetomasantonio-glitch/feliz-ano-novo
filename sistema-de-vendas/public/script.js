// Verificar se o usuário está autenticado
async function verificarAutenticacao() {
    try {
        const response = await fetch('/api/sessao');
        const data = await response.json();
        
        if (data.autenticado) {
            // Redirecionar para a página apropriada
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
async function fazerLogin(email, senha) {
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
            return true;
        } else {
            mostrarMensagem(data.erro, 'erro');
            return false;
        }
    } catch (error) {
        mostrarMensagem('Erro de conexão', 'erro');
        return false;
    }
}

// Função de logout
async function logout() {
    try {
        await fetch('/api/logout', { method: 'POST' });
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Erro ao fazer logout:', error);
    }
}

// Mostrar mensagem para o usuário
function mostrarMensagem(mensagem, tipo = 'info') {
    // Criar elemento de mensagem se não existir
    let mensagemEl = document.getElementById('mensagem');
    if (!mensagemEl) {
        mensagemEl = document.createElement('div');
        mensagemEl.id = 'mensagem';
        document.body.appendChild(mensagemEl);
    }
    
    mensagemEl.textContent = mensagem;
    mensagemEl.className = `mensagem ${tipo}`;
    
    // Remover mensagem após 5 segundos
    setTimeout(() => {
        mensagemEl.textContent = '';
        mensagemEl.className = 'mensagem';
    }, 5000);
}

// Carregar vendas
async function carregarVendas() {
    try {
        const response = await fetch('/api/vendas');
        if (!response.ok) throw new Error('Erro ao carregar vendas');
        
        const vendas = await response.json();
        return vendas;
    } catch (error) {
        console.error('Erro ao carregar vendas:', error);
        mostrarMensagem('Erro ao carregar vendas', 'erro');
        return [];
    }
}

// Carregar produtos
async function carregarProdutos() {
    try {
        const response = await fetch('/api/produtos');
        if (!response.ok) throw new Error('Erro ao carregar produtos');
        
        const produtos = await response.json();
        return produtos;
    } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        mostrarMensagem('Erro ao carregar produtos', 'erro');
        return [];
    }
}

// Formatar valor monetário
function formatarMoeda(valor) {
    return `MT ${parseFloat(valor).toFixed(2)}`;
}

// Formatar data
function formatarData(dataString) {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR');
}

// Validar email
function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Validar senha
function validarSenha(senha) {
    return senha.length >= 6;
}

// Debounce function para otimizar pesquisas
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Exportar dados para CSV
function exportarParaCSV(dados, nomeArquivo) {
    if (dados.length === 0) return;
    
    const cabecalhos = Object.keys(dados[0]);
    const linhasCSV = [
        cabecalhos.join(','),
        ...dados.map(linha => 
            cabecalhos.map(cabecalho => {
                const valor = linha[cabecalho];
                return typeof valor === 'string' && valor.includes(',') ? `"${valor}"` : valor;
            }).join(',')
        )
    ];
    
    const csvContent = linhasCSV.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${nomeArquivo}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Funções para manipulação do DOM
function criarElemento(tag, classes = [], texto = '') {
    const elemento = document.createElement(tag);
    if (classes.length > 0) {
        elemento.className = classes.join(' ');
    }
    if (texto) {
        elemento.textContent = texto;
    }
    return elemento;
}

function limparElemento(elemento) {
    while (elemento.firstChild) {
        elemento.removeChild(elemento.firstChild);
    }
}

// Loader de carregamento
function mostrarLoader() {
    let loader = document.getElementById('loader');
    if (!loader) {
        loader = document.createElement('div');
        loader.id = 'loader';
        loader.className = 'loader';
        loader.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(loader);
    }
    loader.style.display = 'flex';
}

function esconderLoader() {
    const loader = document.getElementById('loader');
    if (loader) {
        loader.style.display = 'none';
    }
}

// Event listener para forms com validação
function configurarFormulario(formId, callback) {
    const form = document.getElementById(formId);
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Validar todos os campos required
            const campos = form.querySelectorAll('[required]');
            let valido = true;
            
            campos.forEach(campo => {
                if (!campo.value.trim()) {
                    campo.style.borderColor = 'red';
                    valido = false;
                } else {
                    campo.style.borderColor = '';
                }
            });
            
            if (!valido) {
                mostrarMensagem('Preencha todos os campos obrigatórios', 'erro');
                return;
            }
            
            mostrarLoader();
            try {
                await callback(form);
            } catch (error) {
                console.error('Erro no formulário:', error);
                mostrarMensagem('Erro ao processar formulário', 'erro');
            } finally {
                esconderLoader();
            }
        });
    }
}

// Inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    // Adicionar estilos para o loader
    const estiloLoader = `
        .loader {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.8);
            display: none;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        }
        .spinner {
            width: 40px;
            height: 40px;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #3498db;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        .mensagem {
            padding: 10px;
            margin: 10px 0;
            border-radius: 4px;
            text-align: center;
        }
        .mensagem.info {
            background: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        .mensagem.erro {
            background: #f8d7da;
            color: #721c24;
            border: 1px solid #f5c6cb;
        }
    `;
    
    const styleSheet = document.createElement('style');
    styleSheet.textContent = estiloLoader;
    document.head.appendChild(styleSheet);
    
    // Verificar autenticação se estiver na página de login
    if (window.location.pathname.endsWith('login.html')) {
        verificarAutenticacao();
    }
});