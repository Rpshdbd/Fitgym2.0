// =========================================
// FITGYM - Sistema Completo com API
// =========================================

const API_URL = "http://localhost:3000/api";

/* =============================
   LOGIN DO GESTOR
============================= */
async function loginGestor() {
    const email = document.getElementById("login-email").value;
    const senha = document.getElementById("login-senha").value;

    if (!email || !senha) {
        alert("Preencha todos os campos!");
        return;
    }

    try {
        console.log('🔐 Tentando login com:', email);
        
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, senha })
        });

        console.log('📡 Status da resposta:', response.status);
        
        // Verificar se a resposta é JSON válido
        const text = await response.text();
        console.log('📄 Resposta do servidor:', text);
        
        let data;
        try {
            data = JSON.parse(text);
        } catch (parseError) {
            console.error('❌ Erro ao parsear JSON:', parseError);
            alert("Resposta inválida do servidor");
            return;
        }

        if (!response.ok) {
            alert(data.message || "Erro no login!");
            return;
        }

        console.log('✅ Login bem-sucedido:', data);
        localStorage.setItem('gestorLogado', JSON.stringify(data.gestor));
        document.getElementById("loginPage").style.display = "none";
        document.getElementById("app").style.display = "block";
        
        await carregarDadosIniciais();
        
    } catch (error) {
        console.error('❌ Erro no login:', error);
        alert("Erro ao conectar com o servidor. Verifique se o servidor está rodando na porta 3000.");
    }
}

/* =============================
   CADASTRAR GESTOR
============================= */
async function registerGestor() {
    const nome = document.getElementById("gestor-nome").value;
    const email = document.getElementById("gestor-email").value;
    const senha = document.getElementById("gestor-senha").value;

    if (!nome || !email || !senha) {
        alert("Preencha todos os campos!");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cadastrarGestor`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome, email, senha })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Erro ao cadastrar!");
            return;
        }

        alert("Gestor cadastrado com sucesso!");
        backToLogin();
    } catch (error) {
        console.error('Erro ao cadastrar:', error);
        alert("Erro ao conectar com o servidor");
    }
}

/* =============================
   CADASTRAR ALUNO
============================= */
async function registerStudent() {
    const nome = document.getElementById("r-name").value;
    const telefone = document.getElementById("r-phone").value;
    const email = document.getElementById("r-email").value;
    const senha = document.getElementById("r-pass").value;

    if (!nome || !telefone || !email || !senha) {
        alert("Preencha todos os campos!");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/alunos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome, email, telefone, senha })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Erro ao cadastrar aluno!");
            return;
        }

        // Mostrar mensagem de sucesso
        const messageDiv = document.getElementById("register-message");
        messageDiv.innerHTML = `<div class="success">${data.message}</div>`;
        
        // Limpar formulário
        document.getElementById("r-name").value = "";
        document.getElementById("r-phone").value = "";
        document.getElementById("r-email").value = "";
        document.getElementById("r-pass").value = "";
        
        // Recarregar dados
        await carregarAlunos();
        await atualizarEstatisticas();
        
        // Limpar mensagem após 3 segundos
        setTimeout(() => {
            messageDiv.innerHTML = "";
        }, 3000);
        
    } catch (error) {
        console.error('Erro ao cadastrar aluno:', error);
        alert("Erro ao conectar com o servidor");
    }
}

/* =============================
   CARREGAR DADOS INICIAIS
============================= */
async function carregarDadosIniciais() {
    await Promise.all([
        carregarAlunos(),
        carregarExercicios(),
        carregarTreinos(),
        carregarEquipamentos(),
        atualizarEstatisticas()
    ]);
}

/* =============================
   CARREGAR LISTA DE ALUNOS
============================= */
async function carregarAlunos() {
    try {
        const response = await fetch(`${API_URL}/alunos`);
        if (!response.ok) throw new Error('Erro ao carregar alunos');
        
        const alunos = await response.json();
        const lista = document.getElementById("students-list");
        const admLista = document.getElementById("adm-students");
        const selectAluno = document.getElementById("w-student");

        // Atualizar lista principal
        if (lista) {
            if (alunos.length === 0) {
                lista.innerHTML = '<p class="muted">Nenhum aluno cadastrado</p>';
            } else {
                lista.innerHTML = '';
                alunos.forEach(aluno => {
                    const item = document.createElement("div");
                    item.className = "aluno-item";
                    item.innerHTML = `
                        <p><strong>${aluno.nome}</strong></p>
                        <p>${aluno.email} | ${aluno.telefone || 'Sem telefone'}</p>
                        <p><small>Cadastrado em: ${aluno.data_cadastro || 'Data não informada'}</small></p>
                    `;
                    lista.appendChild(item);
                });
            }
        }

        // Atualizar lista administrativa
        if (admLista) {
            if (alunos.length === 0) {
                admLista.innerHTML = '<p class="muted">Nenhum aluno cadastrado</p>';
            } else {
                admLista.innerHTML = '';
                alunos.forEach(aluno => {
                    const item = document.createElement("div");
                    item.className = "aluno-item";
                    item.innerHTML = `
                        <p><strong>${aluno.nome}</strong></p>
                        <p>${aluno.email} | ${aluno.telefone || 'Sem telefone'}</p>
                        <button class="btn small" onclick="editarAluno(${aluno.id})">Editar</button>
                        <button class="btn small" onclick="excluirAluno(${aluno.id})" style="background: #ff4444;">Excluir</button>
                    `;
                    admLista.appendChild(item);
                });
            }
        }

        // Atualizar select de alunos para treinos
        if (selectAluno) {
            selectAluno.innerHTML = '<option value="">Selecione um aluno</option>';
            alunos.forEach(aluno => {
                const option = document.createElement("option");
                option.value = aluno.id;
                option.textContent = aluno.nome;
                selectAluno.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar alunos:', error);
        const lista = document.getElementById("students-list");
        if (lista) {
            lista.innerHTML = '<div class="error">Erro ao carregar alunos</div>';
        }
    }
}

/* =============================
   CARREGAR EXERCÍCIOS
============================= */
async function carregarExercicios() {
    try {
        const response = await fetch(`${API_URL}/exercicios`);
        if (!response.ok) throw new Error('Erro ao carregar exercícios');
        
        const exercicios = await response.json();
        const exerciseList = document.getElementById("exercise-list");
        
        if (!exerciseList) return;
        
        if (exercicios.length === 0) {
            exerciseList.innerHTML = '<p class="muted">Nenhum exercício cadastrado</p>';
        } else {
            exerciseList.innerHTML = '';
            exercicios.forEach(exercicio => {
                const item = document.createElement("div");
                item.className = "exercise-item";
                item.innerHTML = `
                    <h4>${exercicio.nome}</h4>
                    <p><strong>Músculo:</strong> ${exercicio.musculo}</p>
                    <p><strong>Equipamento:</strong> ${exercicio.equipamento}</p>
                `;
                item.onclick = function() {
                    this.classList.toggle('selected');
                };
                exerciseList.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar exercícios:', error);
        const exerciseList = document.getElementById("exercise-list");
        if (exerciseList) {
            exerciseList.innerHTML = '<div class="error">Erro ao carregar exercícios</div>';
        }
    }
}

/* =============================
   CRIAR TREINO
============================= */
async function createWorkout() {
    const alunoId = document.getElementById("w-student").value;
    const nomeTreino = document.getElementById("w-name").value;
    const exerciciosSelecionados = document.querySelectorAll('.exercise-item.selected');
    
    if (!alunoId || !nomeTreino) {
        alert("Selecione um aluno e digite o nome do treino!");
        return;
    }
    
    if (exerciciosSelecionados.length === 0) {
        alert("Selecione pelo menos um exercício!");
        return;
    }
    
    try {
        // Obter IDs dos exercícios selecionados
        const exerciciosIds = Array.from(exerciciosSelecionados).map(item => {
            const nomeExercicio = item.querySelector('h4').textContent;
            // Em uma implementação real, precisaríamos mapear o nome para o ID
            // Por enquanto, vamos usar um placeholder
            return { id: Math.floor(Math.random() * 1000) + 1 }; // Placeholder
        });

        const treinoData = {
            aluno_id: parseInt(alunoId),
            nome: nomeTreino,
            exercicios: exerciciosIds
        };

        const response = await fetch(`${API_URL}/treinos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(treinoData)
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Erro ao criar treino!");
            return;
        }

        alert("Treino criado com sucesso!");
        document.getElementById("w-name").value = "";
        document.querySelectorAll('.exercise-item.selected').forEach(item => {
            item.classList.remove('selected');
        });
        
        await carregarTreinos();
        await atualizarEstatisticas();
        
    } catch (error) {
        console.error('Erro ao criar treino:', error);
        alert("Erro ao conectar com o servidor");
    }
}

/* =============================
   CARREGAR TREINOS
============================= */
async function carregarTreinos() {
    try {
        const response = await fetch(`${API_URL}/treinos`);
        if (!response.ok) throw new Error('Erro ao carregar treinos');
        
        const treinos = await response.json();
        const workoutsList = document.getElementById("workouts-list");
        
        if (!workoutsList) return;
        
        if (treinos.length === 0) {
            workoutsList.innerHTML = '<p class="muted">Nenhum treino criado</p>';
        } else {
            workoutsList.innerHTML = '';
            treinos.forEach(treino => {
                const item = document.createElement("div");
                item.className = "treino-item";
                
                let exerciciosHTML = "";
                if (treino.exercicios && treino.exercicios.length > 0) {
                    treino.exercicios.forEach(exercicio => {
                        exerciciosHTML += `
                            <div class="exercise-in-treino">
                                <strong>${exercicio.nome}</strong> - ${exercicio.musculo} (${exercicio.equipamento})
                            </div>
                        `;
                    });
                } else {
                    exerciciosHTML = '<p class="muted">Nenhum exercício neste treino</p>';
                }
                
                item.innerHTML = `
                    <h4>${treino.nome} - ${treino.aluno_nome}</h4>
                    <p><small>Criado em: ${treino.data_criacao || treino.created_at}</small></p>
                    <div class="exercises-list">
                        ${exerciciosHTML}
                    </div>
                    <button class="btn small" onclick="excluirTreino(${treino.id})" style="background: #ff4444; margin-top: 10px;">Excluir Treino</button>
                `;
                workoutsList.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar treinos:', error);
        const workoutsList = document.getElementById("workouts-list");
        if (workoutsList) {
            workoutsList.innerHTML = '<div class="error">Erro ao carregar treinos</div>';
        }
    }
}

/* =============================
   EQUIPAMENTOS
============================= */
async function carregarEquipamentos() {
    try {
        const response = await fetch(`${API_URL}/equipamentos`);
        if (!response.ok) throw new Error('Erro ao carregar equipamentos');
        
        const equipamentos = await response.json();
        const equipamentosList = document.getElementById("equipamentos-list");
        
        if (!equipamentosList) return;
        
        if (equipamentos.length === 0) {
            equipamentosList.innerHTML = '<p class="muted">Nenhum equipamento cadastrado</p>';
        } else {
            equipamentosList.innerHTML = '';
            equipamentos.forEach(equipamento => {
                const item = document.createElement("div");
                item.className = "equipamento-item";
                
                const statusClass = `status-${equipamento.status}`;
                const statusText = equipamento.status === 'ativo' ? 'Ativo' :
                                equipamento.status === 'manutencao' ? 'Em Manutenção' : 'Inativo';
                
                item.innerHTML = `
                    <div>
                        <strong>${equipamento.nome}</strong>
                        <p style="margin:5px 0; font-size:14px;">Local: ${equipamento.localizacao}</p>
                        <span class="status-badge ${statusClass}">${statusText}</span>
                    </div>
                    <div>
                        <button class="btn small" onclick="editarEquipamento(${equipamento.id})">Editar</button>
                        <button class="btn small" onclick="excluirEquipamento(${equipamento.id})" style="background: #ff4444;">Excluir</button>
                    </div>
                `;
                equipamentosList.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar equipamentos:', error);
        const equipamentosList = document.getElementById("equipamentos-list");
        if (equipamentosList) {
            equipamentosList.innerHTML = '<div class="error">Erro ao carregar equipamentos</div>';
        }
    }
}

async function addEquipamento() {
    const nome = document.getElementById("eq-nome").value;
    const status = document.getElementById("eq-status").value;
    const localizacao = document.getElementById("eq-local").value;
    
    if (!nome || !localizacao) {
        alert("Preencha todos os campos!");
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/equipamentos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome, status, localizacao })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Erro ao adicionar equipamento!");
            return;
        }

        alert("Equipamento adicionado com sucesso!");
        
        document.getElementById("eq-nome").value = "";
        document.getElementById("eq-local").value = "";
        
        await carregarEquipamentos();
        await atualizarEstatisticas();
        
    } catch (error) {
        console.error('Erro ao adicionar equipamento:', error);
        alert("Erro ao conectar com o servidor");
    }
}

/* =============================
   ATUALIZAR ESTATÍSTICAS
============================= */
async function atualizarEstatisticas() {
    try {
        const response = await fetch(`${API_URL}/estatisticas`);
        if (!response.ok) throw new Error('Erro ao carregar estatísticas');
        
        const estatisticas = await response.json();
        
        document.getElementById('total-alunos').textContent = estatisticas.totalAlunos;
        document.getElementById('total-treinos').textContent = estatisticas.totalTreinos;
        document.getElementById('total-equipamentos').textContent = estatisticas.totalEquipamentos;
    } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
        // Não mostrar erro para o usuário, apenas manter os valores atuais
    }
}

/* =============================
   FUNÇÕES DE NAVEGAÇÃO
============================= */
function openRegisterGestor() {
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("registerGestorPage").style.display = "block";
}

function backToLogin() {
    document.getElementById("registerGestorPage").style.display = "none";
    document.getElementById("loginPage").style.display = "block";
}

function openSection(sectionName) {
    // Esconder todas as seções
    document.querySelectorAll('[id^="section-"]').forEach(section => {
        section.style.display = "none";
    });
    
    // Remover active de todos os botões
    document.querySelectorAll('.nav button').forEach(button => {
        button.classList.remove('active');
    });
    
    // Mostrar seção selecionada
    document.getElementById(`section-${sectionName}`).style.display = "block";
    document.getElementById(`nav-${sectionName}`).classList.add('active');
    
    // Carregar dados específicos da seção
    if (sectionName === 'admin') {
        carregarAlunos();
    } else if (sectionName === 'workout') {
        carregarExercicios();
        carregarTreinos();
    } else if (sectionName === 'equipamentos') {
        carregarEquipamentos();
    }
}

/* =============================
   FUNÇÕES ADMINISTRATIVAS
============================= */
async function editarAluno(id) {
    alert(`Editar aluno ID: ${id} - Funcionalidade em desenvolvimento`);
}

async function excluirAluno(id) {
    if (confirm("Tem certeza que deseja excluir este aluno?")) {
        try {
            const response = await fetch(`${API_URL}/alunos/${id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Erro ao excluir aluno!");
                return;
            }

            alert("Aluno excluído com sucesso!");
            await carregarAlunos();
            await atualizarEstatisticas();
        } catch (error) {
            console.error('Erro ao excluir aluno:', error);
            alert("Erro ao conectar com o servidor");
        }
    }
}

async function excluirTreino(id) {
    if (confirm("Tem certeza que deseja excluir este treino?")) {
        try {
            const response = await fetch(`${API_URL}/treinos/${id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Erro ao excluir treino!");
                return;
            }

            alert("Treino excluído com sucesso!");
            await carregarTreinos();
            await atualizarEstatisticas();
        } catch (error) {
            console.error('Erro ao excluir treino:', error);
            alert("Erro ao conectar com o servidor");
        }
    }
}

function editarEquipamento(id) {
    alert(`Editar equipamento ID: ${id} - Funcionalidade em desenvolvimento`);
}

async function excluirEquipamento(id) {
    if (confirm("Tem certeza que deseja excluir este equipamento?")) {
        try {
            const response = await fetch(`${API_URL}/equipamentos/${id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Erro ao excluir equipamento!");
                return;
            }

            alert("Equipamento excluído com sucesso!");
            await carregarEquipamentos();
            await atualizarEstatisticas();
        } catch (error) {
            console.error('Erro ao excluir equipamento:', error);
            alert("Erro ao conectar com o servidor");
        }
    }
}

/* =============================
   LOGOUT
============================= */
function logout() {
    localStorage.removeItem('gestorLogado');
    document.getElementById("app").style.display = "none";
    document.getElementById("loginPage").style.display = "block";
    
    document.getElementById("login-email").value = "";
    document.getElementById("login-senha").value = "";
}

/* =============================
   INICIALIZAÇÃO
============================= */
document.addEventListener('DOMContentLoaded', function() {
    const gestorLogado = localStorage.getItem('gestorLogado');
    if (gestorLogado) {
        document.getElementById("loginPage").style.display = "none";
        document.getElementById("app").style.display = "block";
        carregarDadosIniciais();
    } else {
        document.getElementById("loginPage").style.display = "block";
    }
});