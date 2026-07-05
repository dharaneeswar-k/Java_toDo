const API_URL = 'http://localhost:8080/api/todos';

const todoForm = document.getElementById('todo-form');
const todoTitleInput = document.getElementById('todo-title');
const todoDescInput = document.getElementById('todo-description');
const editGroup = document.getElementById('edit-group');
const todoList = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const loadingSpinner = document.getElementById('loading-spinner');

const totalTasksEl = document.getElementById('total-tasks');
const completedTasksEl = document.getElementById('completed-tasks');
const pendingTasksEl = document.getElementById('pending-tasks');

const filterBtns = document.querySelectorAll('.filter-btn');

const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const closeModalBtn = document.getElementById('close-modal');
const cancelEditBtn = document.getElementById('cancel-edit');
const editIdInput = document.getElementById('edit-id');
const editTitleInput = document.getElementById('edit-title');
const editDescInput = document.getElementById('edit-description');

const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');

let todos = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
    fetchTodos();

    todoTitleInput.addEventListener('focus', () => {
        editGroup.classList.remove('hidden');
    });
});

todoForm.addEventListener('submit', createTodo);

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        currentFilter = btn.dataset.filter;
        renderTodos();
    });
});

closeModalBtn.addEventListener('click', closeModal);
cancelEditBtn.addEventListener('click', closeModal);
editForm.addEventListener('submit', updateTodo);

window.addEventListener('click', (e) => {
    if (e.target === editModal) {
        closeModal();
    }
});

async function fetchTodos() {
    showLoading(true);
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Failed to fetch tasks');

        todos = await response.json();
        updateStats();
        renderTodos();
    } catch (error) {
        showToast('Error loading tasks', 'error');
        console.error(error);
    } finally {
        showLoading(false);
    }
}

async function createTodo(e) {
    e.preventDefault();

    const title = todoTitleInput.value.trim();
    const description = todoDescInput.value.trim();

    if (!title) return;

    const newTodo = {
        title,
        description,
        completed: false
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newTodo)
        });

        if (!response.ok) throw new Error('Failed to create task');

        const createdTodo = await response.json();
        todos.unshift(createdTodo);

        todoForm.reset();
        editGroup.classList.add('hidden');
        todoTitleInput.blur();

        updateStats();
        renderTodos();
        showToast('Task added successfully');
    } catch (error) {
        showToast('Error creating task', 'error');
        console.error(error);
    }
}

async function toggleTodoStatus(id) {
    try {
        const response = await fetch(`${API_URL}/${id}/toggle`, {
            method: 'PATCH'
        });

        if (!response.ok) throw new Error('Failed to update status');

        const updatedTodo = await response.json();

        todos = todos.map(todo => todo.id === id ? updatedTodo : todo);

        updateStats();
        renderTodos();
    } catch (error) {
        showToast('Error updating task status', 'error');
        console.error(error);
    }
}

async function deleteTodo(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Failed to delete task');

        todos = todos.filter(todo => todo.id !== id);

        updateStats();
        renderTodos();
        showToast('Task deleted successfully');
    } catch (error) {
        showToast('Error deleting task', 'error');
        console.error(error);
    }
}

async function updateTodo(e) {
    e.preventDefault();

    const id = parseInt(editIdInput.value);
    const title = editTitleInput.value.trim();
    const description = editDescInput.value.trim();

    if (!title) return;

    const currentTodo = todos.find(t => t.id === id);
    if (!currentTodo) return;

    const updatedData = {
        title,
        description,
        completed: currentTodo.completed
    };

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updatedData)
        });

        if (!response.ok) throw new Error('Failed to update task');

        const updatedTodo = await response.json();

        todos = todos.map(todo => todo.id === id ? updatedTodo : todo);

        closeModal();
        renderTodos();
        showToast('Task updated successfully');
    } catch (error) {
        showToast('Error updating task', 'error');
        console.error(error);
    }
}

function renderTodos() {
    todoList.innerHTML = '';

    let filteredTodos = todos;
    if (currentFilter === 'active') {
        filteredTodos = todos.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTodos = todos.filter(t => t.completed);
    }

    if (filteredTodos.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');

        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;

            const date = new Date(todo.createdAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            li.innerHTML = `
                <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''} 
                    onchange="toggleTodoStatus(${todo.id})">
                <div class="todo-content">
                    <div class="todo-title">${escapeHTML(todo.title)}</div>
                    ${todo.description ? `<div class="todo-desc">${escapeHTML(todo.description)}</div>` : ''}
                    <div class="todo-date"><i class="fa-regular fa-clock"></i> ${formattedDate}</div>
                </div>
                <div class="todo-actions">
                    <button class="action-btn edit-btn" onclick="openEditModal(${todo.id})" title="Edit Task">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteTodo(${todo.id})" title="Delete Task">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;

            todoList.appendChild(li);
        });
    }
}

function updateStats() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const pending = total - completed;

    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
}

function openEditModal(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    editIdInput.value = todo.id;
    editTitleInput.value = todo.title;
    editDescInput.value = todo.description || '';

    editModal.classList.remove('hidden');
    editTitleInput.focus();
}

function closeModal() {
    editModal.classList.add('hidden');
    editForm.reset();
}

function showLoading(isLoading) {
    if (isLoading) {
        loadingSpinner.classList.remove('hidden');
        todoList.classList.add('hidden');
        emptyState.classList.add('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
        todoList.classList.remove('hidden');
    }
}

function showToast(message, type = 'success') {
    toastMessage.textContent = message;

    if (type === 'error') {
        toast.classList.add('error');
        toastIcon.className = 'fa-solid fa-circle-exclamation';
    } else {
        toast.classList.remove('error');
        toastIcon.className = 'fa-solid fa-circle-check';
    }

    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
