// Registra o Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('Service Worker registrado com sucesso:', registration);
      })
      .catch(error => {
        console.log('Falha ao registrar o Service Worker:', error);
      });
  });
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. SELEÇÃO DE ELEMENTOS (Tudo junto aqui)
    const taskList = document.getElementById('task-list');
    const addTaskBtn = document.getElementById('add-task-btn');
    const taskModal = document.getElementById('task-modal');
    const cancelBtn = document.getElementById('cancel-btn');
    const taskForm = document.getElementById('task-form');
    const modalTitle = document.getElementById('modal-title');
    const taskIdInput = document.getElementById('task-id');
    const taskNameInput = document.getElementById('task-name');
    const taskDescriptionInput = document.getElementById('task-description');
    const taskPriorityInput = document.getElementById('task-priority');
    const taskIsDailyInput = document.getElementById('task-is-daily');
    const filtersContainer = document.querySelector('.filters');
    const backgroundImageInput = document.getElementById('background-image-input');
    const changeBackgroundBtn = document.getElementById('change-background-btn');

    // 2. VARIÁVEIS PRINCIPAIS
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all';

    // 3. FUNÇÕES PRINCIPAIS (Todas as funções do app moram aqui)

    const resetDailyTasks = () => {
        const today = new Date().toLocaleDateString('pt-BR');
        const lastVisit = localStorage.getItem('lastVisitDate');
        if (today !== lastVisit) {
            tasks.forEach(task => {
                if (task.isDaily && task.completed) {
                    task.completed = false;
                }
            });
            localStorage.setItem('lastVisitDate', today);
            saveTasks();
        }
    };

    const saveTasks = () => {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    };
    
    // FUNÇÕES DO BACKGROUND CORRIGIDAS E MOVIDAS PARA CÁ
    const applySavedBackground = () => {
        const savedImage = localStorage.getItem('backgroundImage');
        if (savedImage) {
            document.body.style.backgroundImage = `url('${savedImage}')`;
        } else {
            document.body.style.backgroundImage = 'none';
        }
    };

    const handleImageSelection = (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageDataUrl = e.target.result;
                localStorage.setItem('backgroundImage', imageDataUrl);
                applySavedBackground();
            };
            reader.readAsDataURL(file);
        }
    };

    const renderTasks = () => {
        // ... (A função renderTasks continua exatamente a mesma, sem alterações)
        taskList.innerHTML = '';
        let filteredTasks;
        if (currentFilter === 'completed') {
            filteredTasks = tasks.filter(task => task.completed);
        } else {
            filteredTasks = tasks.filter(task => !task.completed);
        }
        const priorityOrder = { 'high': 1, 'medium': 2, 'low': 3 };
        filteredTasks.sort((a, b) => {
            const priorityA = priorityOrder[a.priority] || 3;
            const priorityB = priorityOrder[b.priority] || 3;
            return priorityA - priorityB;
        });
        if (filteredTasks.length === 0) {
            let message = "Nenhuma tarefa pendente!";
            if (currentFilter === 'completed') message = "Nenhuma tarefa concluída!";
            taskList.innerHTML = `<p style="text-align: center; color: #888;">${message}</p>`;
            return;
        }
        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;
            li.innerHTML = `
                <div class="task-info">
                    <span class="task-priority-dot ${task.priority || 'medium'}"></span>
                    <span class="task-name">${task.name}</span>
                </div>
                <div class="task-actions">
                    <button class="btn-complete">${task.completed ? 'Desfazer' : 'Concluir'}</button>
                    <button class="btn-edit">Editar</button>
                    <button class="btn-delete">Excluir</button>
                </div>
            `;
            taskList.appendChild(li);
        });
    };

    const toggleModal = (show) => {
        taskModal.classList.toggle('hidden', !show);
    };

    const openNewTaskModal = () => {
        modalTitle.textContent = 'Nova Tarefa';
        taskForm.reset();
        taskIdInput.value = '';
        taskPriorityInput.value = 'medium';
        toggleModal(true);
    };

    const openEditTaskModal = (task) => {
        modalTitle.textContent = 'Editar Tarefa';
        taskIdInput.value = task.id;
        taskNameInput.value = task.name;
        taskDescriptionInput.value = task.description;
        taskPriorityInput.value = task.priority || 'medium';
        taskIsDailyInput.checked = task.isDaily || false;
        toggleModal(true);
    };
    
    // 4. EVENT LISTENERS (Todos os "gatilhos" ficam juntos aqui)

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = taskIdInput.value;
        const name = taskNameInput.value.trim();
        const description = taskDescriptionInput.value.trim();
        const priority = taskPriorityInput.value;
        const isDaily = taskIsDailyInput.checked;

        if (name === '') return;

        if (id) {
            const task = tasks.find(t => t.id == id);
            task.name = name;
            task.description = description;
            task.priority = priority;
            task.isDaily = isDaily;
        } else {
            const newTask = {
                id: Date.now(),
                name: name,
                description: description,
                completed: false,
                priority: priority,
                isDaily: isDaily
            };
            tasks.push(newTask);
        }

        saveTasks();
        renderTasks();
        toggleModal(false);
    });

    addTaskBtn.addEventListener('click', openNewTaskModal);
    cancelBtn.addEventListener('click', () => toggleModal(false));
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) {
            toggleModal(false);
        }
    });

    taskList.addEventListener('click', (e) => {
        const target = e.target;
        const parentLi = target.closest('.task-item');
        if (!parentLi) return;
        const taskId = parentLi.dataset.id;
        const task = tasks.find(t => t.id == taskId);

        if (target.classList.contains('btn-delete')) {
            if (confirm(`Tem certeza que deseja excluir a tarefa "${task.name}"?`)) {
                tasks = tasks.filter(t => t.id != taskId);
                saveTasks();
                renderTasks();
            }
        } else if (target.classList.contains('btn-complete')) {
            task.completed = !task.completed;
            saveTasks();
            renderTasks();
        } else if (target.classList.contains('btn-edit')) {
            openEditTaskModal(task);
        }
    });

    filtersContainer.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') {
            const filter = e.target.dataset.filter;
            currentFilter = filter;
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            renderTasks();
        }
    });

    // LISTENERS DO BACKGROUND CORRIGIDOS E MOVIDOS PARA CÁ
    changeBackgroundBtn.addEventListener('click', () => {
        backgroundImageInput.click();
    });

    backgroundImageInput.addEventListener('change', handleImageSelection);

    // 5. INICIALIZAÇÃO DO APP
    resetDailyTasks();
    renderTasks();
    applySavedBackground();
});
