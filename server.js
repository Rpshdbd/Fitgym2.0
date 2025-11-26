const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(".")); // Serve arquivos da pasta atual

// Configuração do banco - PORTA 3306 (MySQL padrão)
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    port: 3306,
    database: 'fitgym' // Adicionado database direto na configuração
};

// Conexão direta
let connection;

function conectarBanco() {
    connection = mysql.createConnection(dbConfig);
    
    connection.connect(async (err) => {
        if (err) {
            console.error('❌ ERRO MySQL:', err.message);
            console.log('📋 Verifique:');
            console.log('   • XAMPP/WAMP está rodando');
            console.log('   • MySQL está INICIADO');
            console.log('   • Senha está correta (vazia neste caso)');
            return;
        }
        
        console.log('✅ Conectado ao MySQL!');
        await inicializarBanco();
    });

    connection.on('error', (err) => {
        console.error('❌ Erro de conexão:', err);
        // Tentar reconectar após 5 segundos
        setTimeout(() => {
            console.log('🔄 Tentando reconectar ao MySQL...');
            conectarBanco();
        }, 5000);
    });
}

async function inicializarBanco() {
    try {
        // Criar banco se não existir
        await query('CREATE DATABASE IF NOT EXISTS fitgym');
        await query('USE fitgym');
        
        // Criar tabelas
        await criarTabelas();
        console.log('✅ Banco inicializado!');
        
    } catch (error) {
        console.error('❌ Erro ao inicializar:', error.message);
    }
}

function query(sql, params = []) {
    return new Promise((resolve, reject) => {
        connection.query(sql, params, (err, results) => {
            if (err) {
                console.error('❌ Erro na query:', err.message);
                console.error('📋 SQL:', sql);
                reject(err);
            } else {
                resolve(results);
            }
        });
    });
}

async function criarTabelas() {
    const tabelas = [
        `CREATE TABLE IF NOT EXISTS gestores (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            senha VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS alunos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            telefone VARCHAR(20),
            senha VARCHAR(255) NOT NULL,
            data_cadastro DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS equipamentos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            status ENUM('ativo', 'manutencao', 'inativo') DEFAULT 'ativo',
            localizacao VARCHAR(100),
            data_cadastro DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS exercicios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            musculo VARCHAR(50),
            equipamento VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS treinos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            aluno_id INT,
            nome VARCHAR(100) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (aluno_id) REFERENCES alunos(id) ON DELETE CASCADE
        )`,
        
        `CREATE TABLE IF NOT EXISTS treino_exercicios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            treino_id INT,
            exercicio_id INT,
            series INT,
            repeticoes VARCHAR(50),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (treino_id) REFERENCES treinos(id) ON DELETE CASCADE,
            FOREIGN KEY (exercicio_id) REFERENCES exercicios(id) ON DELETE CASCADE
        )`
    ];

    for (const sql of tabelas) {
        try {
            await query(sql);
        } catch (error) {
            console.error('❌ Erro ao criar tabela:', error.message);
        }
    }

    // Inserir exercícios padrão
    const count = await query('SELECT COUNT(*) as total FROM exercicios');
    if (count[0].total === 0) {
        const exercicios = [
            ['Supino Reto', 'Peito', 'Banco de supino'],
            ['Supino Inclinado', 'Peito', 'Banco inclinado'],
            ['Crucifixo', 'Peito', 'Máquina ou halteres'],
            ['Agachamento Livre', 'Pernas', 'Barra'],
            ['Leg Press', 'Pernas', 'Máquina'],
            ['Cadeira Extensora', 'Pernas', 'Máquina'],
            ['Remada Curvada', 'Costas', 'Barra'],
            ['Puxada Alta', 'Costas', 'Máquina'],
            ['Desenvolvimento', 'Ombros', 'Barra ou halteres'],
            ['Elevação Lateral', 'Ombros', 'Halteres'],
            ['Rosca Direta', 'Bíceps', 'Barra ou halteres'],
            ['Tríceps Pulley', 'Tríceps', 'Máquina'],
            ['Abdominal Crunch', 'Abdômen', 'Colchonete'],
            ['Prancha', 'Abdômen', 'Colchonete'],
            ['Esteira', 'Cardio', 'Esteira'],
            ['Bicicleta Ergométrica', 'Cardio', 'Bicicleta']
        ];

        for (const exercicio of exercicios) {
            await query(
                'INSERT INTO exercicios (nome, musculo, equipamento) VALUES (?, ?, ?)',
                exercicio
            );
        }
        console.log('✅ Exercícios inseridos!');
    }

    // Inserir gestor padrão se não existir
    const gestorCount = await query('SELECT COUNT(*) as total FROM gestores');
    if (gestorCount[0].total === 0) {
        await query(
            'INSERT INTO gestores (nome, email, senha) VALUES (?, ?, ?)',
            ['Administrador', 'admin@fitgym.com', '123456']
        );
        console.log('✅ Gestor padrão criado: admin@fitgym.com / 123456');
    }
}

// =========================================
// ROTAS DA API - CORRIGIDAS
// =========================================

// Middleware para usar o banco fitgym
app.use('/api/*', async (req, res, next) => {
    try {
        await query('USE fitgym');
        next();
    } catch (error) {
        res.status(500).json({ error: 'Erro ao acessar o banco de dados' });
    }
});

// LOGIN
app.post("/api/login", async (req, res) => {
    try {
        console.log('📧 Tentativa de login:', req.body);
        
        const { email, senha } = req.body;
        
        if (!email || !senha) {
            return res.status(400).json({ message: "E-mail e senha são obrigatórios" });
        }

        const gestores = await query('SELECT * FROM gestores WHERE email = ?', [email]);

        if (gestores.length === 0) {
            console.log('❌ E-mail não encontrado:', email);
            return res.status(401).json({ message: "Credenciais inválidas" });
        }

        const gestor = gestores[0];
        
        // Comparação simples de senha (em produção usar bcrypt)
        if (senha !== gestor.senha) {
            console.log('❌ Senha incorreta para:', email);
            return res.status(401).json({ message: "Credenciais inválidas" });
        }

        console.log('✅ Login bem-sucedido:', email);
        const { senha: _, ...gestorSemSenha } = gestor;
        res.json({ 
            message: "Login realizado com sucesso", 
            gestor: gestorSemSenha 
        });
        
    } catch (error) {
        console.error('❌ Erro no login:', error);
        res.status(500).json({ error: error.message });
    }
});

// CADASTRAR GESTOR
app.post("/api/cadastrarGestor", async (req, res) => {
    try {
        const { nome, email, senha } = req.body;
        
        if (!nome || !email || !senha) {
            return res.status(400).json({ message: "Todos os campos são obrigatórios" });
        }

        const existe = await query('SELECT id FROM gestores WHERE email = ?', [email]);
        if (existe.length > 0) {
            return res.status(400).json({ message: "E-mail já cadastrado" });
        }

        await query('INSERT INTO gestores (nome, email, senha) VALUES (?, ?, ?)', 
            [nome, email, senha]);
        
        res.json({ message: "Gestor cadastrado com sucesso!" });
        
    } catch (error) {
        console.error('❌ Erro ao cadastrar gestor:', error);
        res.status(500).json({ error: error.message });
    }
});

// ALUNOS
app.get("/api/alunos", async (req, res) => {
    try {
        const alunos = await query('SELECT * FROM alunos ORDER BY nome');
        res.json(alunos);
    } catch (error) {
        console.error('❌ Erro ao buscar alunos:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/alunos", async (req, res) => {
    try {
        const { nome, email, telefone, senha } = req.body;
        
        if (!nome || !email || !senha) {
            return res.status(400).json({ message: "Nome, e-mail e senha são obrigatórios" });
        }

        const existe = await query('SELECT id FROM alunos WHERE email = ?', [email]);
        if (existe.length > 0) {
            return res.status(400).json({ message: "E-mail já cadastrado" });
        }

        await query(
            'INSERT INTO alunos (nome, email, telefone, senha, data_cadastro) VALUES (?, ?, ?, ?, ?)',
            [nome, email, telefone, senha, new Date().toISOString().split('T')[0]]
        );
        
        res.json({ message: "Aluno cadastrado com sucesso!" });
        
    } catch (error) {
        console.error('❌ Erro ao cadastrar aluno:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/alunos/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await query('DELETE FROM alunos WHERE id = ?', [id]);
        res.json({ message: "Aluno excluído com sucesso!" });
    } catch (error) {
        console.error('❌ Erro ao excluir aluno:', error);
        res.status(500).json({ error: error.message });
    }
});

// EXERCÍCIOS
app.get("/api/exercicios", async (req, res) => {
    try {
        const exercicios = await query('SELECT * FROM exercicios ORDER BY nome');
        res.json(exercicios);
    } catch (error) {
        console.error('❌ Erro ao buscar exercícios:', error);
        res.status(500).json({ error: error.message });
    }
});

// EQUIPAMENTOS
app.get("/api/equipamentos", async (req, res) => {
    try {
        const equipamentos = await query('SELECT * FROM equipamentos ORDER BY nome');
        res.json(equipamentos);
    } catch (error) {
        console.error('❌ Erro ao buscar equipamentos:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/equipamentos", async (req, res) => {
    try {
        const { nome, status, localizacao } = req.body;
        
        if (!nome || !localizacao) {
            return res.status(400).json({ message: "Nome e localização são obrigatórios" });
        }

        await query(
            'INSERT INTO equipamentos (nome, status, localizacao, data_cadastro) VALUES (?, ?, ?, ?)',
            [nome, status || 'ativo', localizacao, new Date().toISOString().split('T')[0]]
        );
        
        res.json({ message: "Equipamento adicionado com sucesso!" });
        
    } catch (error) {
        console.error('❌ Erro ao adicionar equipamento:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/equipamentos/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await query('DELETE FROM equipamentos WHERE id = ?', [id]);
        res.json({ message: "Equipamento excluído com sucesso!" });
    } catch (error) {
        console.error('❌ Erro ao excluir equipamento:', error);
        res.status(500).json({ error: error.message });
    }
});

// TREINOS
app.get("/api/treinos", async (req, res) => {
    try {
        const treinos = await query(`
            SELECT t.*, a.nome as aluno_nome 
            FROM treinos t 
            LEFT JOIN alunos a ON t.aluno_id = a.id 
            ORDER BY t.created_at DESC
        `);
        
        // Buscar exercícios para cada treino
        for (let treino of treinos) {
            const exercicios = await query(`
                SELECT e.*, te.series, te.repeticoes 
                FROM treino_exercicios te 
                JOIN exercicios e ON te.exercicio_id = e.id 
                WHERE te.treino_id = ?
            `, [treino.id]);
            
            treino.exercicios = exercicios;
        }
        
        res.json(treinos);
    } catch (error) {
        console.error('❌ Erro ao buscar treinos:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/treinos", async (req, res) => {
    try {
        const { aluno_id, nome, exercicios } = req.body;
        
        if (!aluno_id || !nome) {
            return res.status(400).json({ message: "Aluno e nome do treino são obrigatórios" });
        }

        // Inserir treino
        const result = await query(
            'INSERT INTO treinos (aluno_id, nome) VALUES (?, ?)',
            [aluno_id, nome]
        );
        
        const treinoId = result.insertId;

        // Inserir exercícios do treino
        if (exercicios && exercicios.length > 0) {
            for (const exercicio of exercicios) {
                await query(
                    'INSERT INTO treino_exercicios (treino_id, exercicio_id, series, repeticoes) VALUES (?, ?, ?, ?)',
                    [treinoId, exercicio.id, exercicio.series || 3, exercicio.repeticoes || '8-12']
                );
            }
        }
        
        res.json({ message: "Treino criado com sucesso!", treinoId });
        
    } catch (error) {
        console.error('❌ Erro ao criar treino:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/treinos/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await query('DELETE FROM treinos WHERE id = ?', [id]);
        res.json({ message: "Treino excluído com sucesso!" });
    } catch (error) {
        console.error('❌ Erro ao excluir treino:', error);
        res.status(500).json({ error: error.message });
    }
});

// ESTATÍSTICAS
app.get("/api/estatisticas", async (req, res) => {
    try {
        const [alunos] = await query('SELECT COUNT(*) as total FROM alunos');
        const [equipamentos] = await query('SELECT COUNT(*) as total FROM equipamentos');
        const [treinos] = await query('SELECT COUNT(*) as total FROM treinos');
        
        res.json({
            totalAlunos: alunos.total,
            totalEquipamentos: equipamentos.total,
            totalTreinos: treinos.total
        });
    } catch (error) {
        console.error('❌ Erro ao buscar estatísticas:', error);
        res.status(500).json({ error: error.message });
    }
});

// Rota principal - SERVE O ARQUIVO HTML
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Rota para servir o app.js
app.get("/app.js", (req, res) => {
    res.sendFile(path.join(__dirname, 'app.js'));
});

// Rota para servir o style.css
app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, 'style.css'));
});

// Middleware de erro
app.use((err, req, res, next) => {
    console.error('❌ Erro não tratado:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
});

// Rota não encontrada
app.use((req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
});

// Iniciar servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor FITGYM rodando: http://localhost:${PORT}`);
    console.log('🔌 Conectando ao MySQL...');
    conectarBanco();
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Encerrando servidor...');
    if (connection) {
        connection.end();
    }
    process.exit(0);
});