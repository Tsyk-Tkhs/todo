// ============================================================
// State
// ============================================================
let todos = JSON.parse(localStorage.getItem('todos') || '[]');
let filter = 'all';

// ============================================================
// DOM References
// ============================================================
const todoInput       = document.getElementById('todoInput');
const addBtn          = document.getElementById('addBtn');
const todoList        = document.getElementById('todoList');
const itemCount       = document.getElementById('itemCount');
const clearBtn        = document.getElementById('clearCompleted');
const filterBtns      = document.querySelectorAll('.filter-bar__btn');

// ============================================================
// Persistence
// ============================================================
function save() {
  localStorage.setItem('todos', JSON.stringify(todos));
}

// ============================================================
// Helpers
// ============================================================
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function getFiltered() {
  if (filter === 'active')    return todos.filter(t => !t.done);
  if (filter === 'completed') return todos.filter(t => t.done);
  return todos;
}

// ============================================================
// Render
// ============================================================
function render() {
  const list = getFiltered();
  todoList.innerHTML = '';

  if (list.length === 0) {
    renderEmpty();
  } else {
    list.forEach(todo => todoList.appendChild(buildItem(todo)));
  }

  updateFooter();
}

function renderEmpty() {
  const messages = {
    all:       ['📋', 'タスクを追加してみましょう'],
    active:    ['✅', '未完了のタスクはありません'],
    completed: ['🎉', '完了済みのタスクはありません'],
  };
  const [icon, text] = messages[filter];

  const li = document.createElement('li');
  li.className = 'todo-item empty';
  li.innerHTML = `<span class="empty__icon">${icon}</span><span class="empty__text">${text}</span>`;
  todoList.appendChild(li);
}

function buildItem(todo) {
  const li = document.createElement('li');
  li.className = `todo-item${todo.done ? ' completed' : ''}`;
  li.dataset.id = todo.id;

  // Checkbox
  const checkbox = document.createElement('div');
  checkbox.className = 'todo-item__checkbox';
  checkbox.setAttribute('role', 'checkbox');
  checkbox.setAttribute('aria-checked', String(todo.done));
  checkbox.setAttribute('tabindex', '0');
  checkbox.innerHTML = `
    <span class="check-icon">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M2.5 7l3.5 3.5 5.5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </span>`;

  const toggle = () => toggleDone(todo.id);
  checkbox.addEventListener('click', toggle);
  checkbox.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });

  // Text
  const text = document.createElement('span');
  text.className = 'todo-item__text';
  text.textContent = todo.text;
  text.setAttribute('title', 'ダブルクリックで編集');
  text.addEventListener('dblclick', () => startEdit(todo.id, li));

  // Delete
  const del = document.createElement('button');
  del.className = 'todo-item__delete';
  del.setAttribute('aria-label', '削除');
  del.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
  del.addEventListener('click', () => removeTodo(todo.id, li));

  li.appendChild(checkbox);
  li.appendChild(text);
  li.appendChild(del);
  return li;
}

function updateFooter() {
  const activeCount = todos.filter(t => !t.done).length;
  const hasCompleted = todos.some(t => t.done);

  itemCount.textContent = `${activeCount} 件の未完了タスク`;
  clearBtn.classList.toggle('visible', hasCompleted);
}

// ============================================================
// Actions
// ============================================================
function addTodo() {
  const text = todoInput.value.trim();
  if (!text) {
    shake(todoInput);
    return;
  }

  const todo = { id: uid(), text, done: false };
  todos.unshift(todo);
  save();
  todoInput.value = '';
  render();

  // Animate newly added item
  const first = todoList.querySelector('.todo-item:not(.empty)');
  if (first) {
    first.classList.add('is-entering');
    first.addEventListener('animationend', () => first.classList.remove('is-entering'), { once: true });
  }
}

function toggleDone(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  todo.done = !todo.done;
  save();
  render();
}

function removeTodo(id, li) {
  li.classList.add('is-leaving');
  li.addEventListener('animationend', () => {
    todos = todos.filter(t => t.id !== id);
    save();
    render();
  }, { once: true });
}

function startEdit(id, li) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  const textEl = li.querySelector('.todo-item__text');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'todo-item__edit';
  input.value = todo.text;
  input.maxLength = 200;
  li.replaceChild(input, textEl);
  input.focus();
  input.select();

  const commit = () => {
    const newText = input.value.trim();
    if (newText) todo.text = newText;
    save();
    render();
  };

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { input.removeEventListener('blur', commit); commit(); }
    if (e.key === 'Escape') { input.removeEventListener('blur', commit); render(); }
  });
}

function clearCompleted() {
  todos = todos.filter(t => !t.done);
  save();
  render();
}

// ============================================================
// UX Helpers
// ============================================================
function shake(el) {
  el.style.animation = 'none';
  el.getBoundingClientRect(); // reflow
  el.style.animation = 'shake 0.35s ease';
  el.addEventListener('animationend', () => { el.style.animation = ''; }, { once: true });
}

// ============================================================
// Event Listeners
// ============================================================
addBtn.addEventListener('click', addTodo);

todoInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addTodo();
});

clearBtn.addEventListener('click', clearCompleted);

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    filter = btn.dataset.filter;
    render();
  });
});

// ============================================================
// Init
// ============================================================
todoInput.focus();
render();
