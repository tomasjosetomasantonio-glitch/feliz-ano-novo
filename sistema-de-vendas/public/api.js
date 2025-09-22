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

// Carregar usuários (apenas admin)
async function carregarUsuarios() {
    try {
        const response = await fetch('/api/usuarios');
        if (!response.ok) throw new Error('Erro ao carregar usuários');
        
        const usuarios = await response.json();
        return usuarios;
    } catch (error) {
        console.error('Erro ao carregar usuários:', error);
        mostrarMensagem('Erro ao carregar usuários', 'erro');
        return [];
    }
}

// Carregar relatórios (apenas admin)
async function carregarRelatorios() {
    try {
        const response = await fetch('/api/relatorios/vendas');
        if (!response.ok) throw new Error('Erro ao carregar relatórios');
        
        const relatorios = await response.json();
        return relatorios;
    } catch (error) {
        console.error('Erro ao carregar relatórios:', error);
        mostrarMensagem('Erro ao carregar relatórios', 'erro');
        return null;
    }
}

// Registrar venda
async function registrarVenda(produtoId, quantidade) {
    try {
        const response = await fetch('/api/vendas', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ produtoId, quantidade })
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.erro || 'Erro ao registrar venda');
        }
        
        return await response.json();
    } catch (error) {
        throw error;
    }
}

// Adicionar produto (apenas admin)
async function adicionarProduto(nome, preco, estoque) {
    try {
        const response = await fetch('/api/produtos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nome, preco, estoque })
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.erro || 'Erro ao adicionar produto');
        }
        
        return await response.json();
    } catch (error) {
        throw error;
    }
}

// Adicionar usuário (apenas admin)
async function adicionarUsuario(nome, email, senha, tipo) {
    try {
        const response = await fetch('/api/usuarios', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nome, email, senha, tipo })
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.erro || 'Erro ao adicionar usuário');
        }
        
        return await response.json();
    } catch (error) {
        throw error;
    }
}