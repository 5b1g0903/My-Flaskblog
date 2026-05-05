// --- 基礎資料 ---
let courseData = [];
let completedCourses = JSON.parse(localStorage.getItem('completedCourses')) || [];
let todos = JSON.parse(localStorage.getItem('userTodos')) || [];
let userThresholds = JSON.parse(localStorage.getItem('userThresholds')) || [
];
let thresholdStatus = JSON.parse(localStorage.getItem('thresholdStatus')) || {};
let reminders = JSON.parse(localStorage.getItem('userReminders')) || [];
let myChart = null;

// --- 初始化 ---
document.addEventListener('DOMContentLoaded', () => {
    // 同步姓名
    const savedName = localStorage.getItem('userName') || "學生";
    const nameEl = document.getElementById('user-name');
    if (nameEl) nameEl.innerText = savedName;

    // 分頁邏輯
    if (document.getElementById('current-date')) {
        const now = new Date();
        document.getElementById('current-date').innerText = `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;
        renderTodos();
        renderReminders();
    }
    if (document.getElementById('threshold-list')) renderThresholds();
});

function saveName() {
    const newName = document.getElementById('user-name').innerText.trim();
    localStorage.setItem('userName', newName || "學生");
}

// --- Excel 分析 (Index) ---
function updateFileName() {
    const file = document.getElementById('courseFile').files[0];
    document.getElementById('file-name-display').innerText = file ? `已選取：${file.name}` : "";
}

async function handleFileUpload() {
    const fileInput = document.getElementById('courseFile');
    const btn = document.getElementById('analyze-btn');
    if (!fileInput.files[0]) return alert("請選取檔案");

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 分析中...';
    const formData = new FormData();
    formData.append('course_file', fileInput.files[0]);

    try {
        const res = await fetch('parser.php', { method: 'POST', body: formData });
        courseData = await res.json();
        document.getElementById('course-display').style.display = "block";
        renderTable();
    } catch (err) { alert("失敗"); }
    btn.innerHTML = "啟動智慧分析";
}

function toggleCourse(id) {
    const idx = completedCourses.indexOf(id);
    if (idx === -1) completedCourses.push(id); else completedCourses.splice(idx, 1);
    localStorage.setItem('completedCourses', JSON.stringify(completedCourses));
    updateStats();
}

function updateStats() {
    const earned = courseData.filter(c => completedCourses.includes(`${c.year}-${c.semester}-${c.name}`)).reduce((s, c) => s + parseFloat(c.credit), 0);
    const total = courseData.reduce((s, c) => s + parseFloat(c.credit), 0);

    document.getElementById('earned-credits').innerText = earned;
    document.getElementById('total-credits').innerText = total;
    document.getElementById('remaining-credits').innerText = Math.max(total - earned, 0);

    const percent = Math.min(Math.round((earned / 128) * 100), 100);
    document.getElementById('progress-text').innerText = `已完成學分：${percent}% (門檻 220 學分)`;
    updateChart(earned, total);
}

function updateChart(earned, total) {
    const ctx = document.getElementById('creditChart');
    if (!ctx) return;
    const data = {
        labels: ['已獲學分', '剩餘學分'],
        datasets: [{ data: [earned, Math.max(128 - earned, 0)], backgroundColor: ['#4361ee', '#e2e8f0'], borderWidth: 0 }]
    };
    if (myChart) { myChart.data = data; myChart.update(); }
    else { myChart = new Chart(ctx, { type: 'doughnut', data: data, options: { cutout: '75%' } }); }
}

function renderTable() {
    document.getElementById('courseBody').innerHTML = courseData.map(c => {
        const id = `${c.year}-${c.semester}-${c.name}`;
        const isDone = completedCourses.includes(id);
        return `<tr class="${isDone ? 'is-completed' : ''}">
            <td><input type="checkbox" onchange="toggleCourse('${id}'); this.closest('tr').classList.toggle('is-completed')" ${isDone ? 'checked' : ''}></td>
            <td>${c.year}年${c.semester}</td><td>${c.type}</td><td>${c.name}</td><td>${c.credit}</td>
        </tr>`;
    }).join('');
    updateStats();
}

// --- 記事本 (Map) ---
function addTodo() {
    const text = document.getElementById('todo-input').value.trim();
    if (!text) return;
    todos.push({ id: Date.now(), text, completed: false });
    localStorage.setItem('userTodos', JSON.stringify(todos));
    document.getElementById('todo-input').value = "";
    renderTodos();
}

function renderTodos() {
    const container = document.getElementById('todo-list');
    if (!container) return;
    container.innerHTML = todos.map(t => `
        <div style="display:flex; align-items:center; padding:10px; border-bottom:1px solid #eee;">
            <input type="checkbox" onchange="toggleTodo(${t.id})" ${t.completed ? 'checked' : ''}>
            <span style="flex:1; margin-left:10px; ${t.completed ? 'text-decoration:line-through; color:#94a3b8;' : ''}">${t.text}</span>
            <button onclick="deleteTodo(${t.id})" style="border:none; background:none; color:#ccc;"><i class="fas fa-trash"></i></button>
        </div>
    `).join('');
}

function toggleTodo(id) { todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t); localStorage.setItem('userTodos', JSON.stringify(todos)); renderTodos(); }
function deleteTodo(id) { todos = todos.filter(t => t.id !== id); localStorage.setItem('userTodos', JSON.stringify(todos)); renderTodos(); }

// --- 提醒 ---
function addReminder() {
    const d = document.getElementById('reminder-date').value;
    const t = document.getElementById('reminder-text').value;
    if (!d || !t) return;
    reminders.push({ date: d, text: t });
    reminders.sort((a, b) => new Date(a.date) - new Date(b.date));
    localStorage.setItem('userReminders', JSON.stringify(reminders));
    renderReminders();
}

function renderReminders() {
    const container = document.getElementById('reminder-list');
    if (!container) return;
    container.innerHTML = reminders.map((r, i) => `
        <div style="border-left:4px solid #4361ee; padding:8px; background:#f0f3ff; margin-bottom:8px; border-radius:4px; position:relative;">
            <small>${r.date}</small><p style="margin:4px 0; font-weight:600;">${r.text}</p>
            <i class="fas fa-times" onclick="deleteRem(${i})" style="position:absolute; right:8px; top:8px; color:#ccc; cursor:pointer;"></i>
        </div>
    `).join('');
}
function deleteRem(i) { reminders.splice(i, 1); localStorage.setItem('userReminders', JSON.stringify(reminders)); renderReminders(); }

// --- 門檻 (Threshold) ---
function renderThresholds() {
    const container = document.getElementById('threshold-list');
    if (!container) return;
    container.innerHTML = userThresholds.map(t => {
        const isDone = thresholdStatus[t.id];
        return `<div style="display:flex; align-items:center; padding:10px; border-bottom:1px solid #eee;">
            <input type="checkbox" onchange="toggleThreshold('${t.id}')" ${isDone ? 'checked' : ''}>
            <span style="flex:1; margin-left:10px; ${isDone ? 'text-decoration:line-through; color:#94a3b8;' : ''}">${t.text}</span>
        </div>`;
    }).join('');
    const done = Object.values(thresholdStatus).filter(v => v).length;
    document.getElementById('threshold-percent').innerText = Math.round((done / userThresholds.length) * 100) + "%";
    document.getElementById('pending-count').innerText = userThresholds.length - done;
}

function toggleThreshold(id) { thresholdStatus[id] = !thresholdStatus[id]; localStorage.setItem('thresholdStatus', JSON.stringify(thresholdStatus)); renderThresholds(); }
function addCustomThreshold() {
    const t = document.getElementById('new-threshold-input').value;
    if (!t) return;
    userThresholds.push({ id: Date.now(), text: t });
    localStorage.setItem('userThresholds', JSON.stringify(userThresholds));
    document.getElementById('new-threshold-input').value = "";
    renderThresholds();
}
// --- 門檻分頁邏輯 ---

// 1. 渲染清單（包含刪除按鈕）
function renderThresholds() {
    const container = document.getElementById('threshold-list');
    if (!container) return;

    container.innerHTML = userThresholds.map(item => {
        const isDone = thresholdStatus[item.id];
        return `
            <div class="threshold-item" style="display: flex; align-items: center; justify-content: space-between; padding: 12px; border-bottom: 1px solid #f1f5f9;">
                <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
                    <input type="checkbox" onchange="toggleThreshold('${item.id}')" ${isDone ? 'checked' : ''} style="width: 18px; height: 18px; cursor: pointer;">
                    <span style="${isDone ? 'text-decoration: line-through; color: #94a3b8;' : 'color: var(--dark); font-weight: 500;'}">
                        ${item.text}
                    </span>
                </div>
                <!-- 刪除按鈕 -->
                <button onclick="removeThreshold('${item.id}')" style="background: none; border: none; color: #ff7675; cursor: pointer; padding: 5px; transition: 0.2s;" onmouseover="this.style.color='#d63031'" onmouseout="this.style.color='#ff7675'">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;
    }).join('');

    // 更新統計數字
    updateThresholdStats();
}

// 2. 刪除門檻的函式
function removeThreshold(id) {
    if (confirm("確定要刪除這個門檻項目嗎？")) {
        // 過濾掉被刪除的 ID
        userThresholds = userThresholds.filter(item => item.id !== id);
        // 同步刪除勾選狀態
        delete thresholdStatus[id];
        
        // 儲存到本地
        localStorage.setItem('userThresholds', JSON.stringify(userThresholds));
        localStorage.setItem('thresholdStatus', JSON.stringify(thresholdStatus));
        
        // 重新渲染畫面
        renderThresholds();
    }
}

// 3. 勾選邏輯 (保持不變)
function toggleThreshold(id) {
    thresholdStatus[id] = !thresholdStatus[id];
    localStorage.setItem('thresholdStatus', JSON.stringify(thresholdStatus));
    renderThresholds();
}

// 4. 新增邏輯 (保持不變)
function addCustomThreshold() {
    const input = document.getElementById('new-threshold-input');
    const text = input.value.trim();
    if (!text) return;

    const newId = 'threshold_' + Date.now();
    userThresholds.push({ id: newId, text: text });
    localStorage.setItem('userThresholds', JSON.stringify(userThresholds));
    
    input.value = "";
    renderThresholds();
}