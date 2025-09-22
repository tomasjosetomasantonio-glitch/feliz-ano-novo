// Formatar valor monetário
function formatarMoeda(valor) {
    return `MT ${parseFloat(valor).toFixed(2)}`;
}

// Formatar data
function formatarData(dataString) {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR');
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