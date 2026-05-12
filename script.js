// ==========================================
// 1. 全域變數與資料初始化
// ==========================================

// 課程規劃 (index.html)
let courseData = [];
let completedCourses = JSON.parse(localStorage.getItem('completedCourses')) || [];
let myChart = null;

// 任務清單與提醒 (map.html)
let todos = JSON.parse(localStorage.getItem('smartPlannerTodos')) || [];
let reminders = JSON.parse(localStorage.getItem('smartPlannerReminders')) || [];

// 畢業門檻 (threshold.html) - 預設給予四個基本門檻
let thresholds = JSON.parse(localStorage.getItem('smartPlannerThresholds')) || [
    { id: 1, text: '英文檢定 (如: 多益 500分)', done: false },
    { id: 2, text: '資訊能力檢定 (取得相關證照)', done: false },
    { id: 3, text: '服務學習時數 (滿 40 小時)', done: false },
    { id: 4, text: '專題實務 (完成口試與報告繳交)', done: false }
];

// ==========================================
// 2. 頁面載入初始化
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // 恢復姓名
    const savedName = localStorage.getItem('userName') || "kiki";
    if (document.getElementById('user-name')) document.getElementById('user-name').innerText = savedName;

    // --- 針對 index.html ---
    const savedTarget = localStorage.getItem('customTargetCredits');
    if (savedTarget && document.getElementById('total-credits')) {
        document.getElementById('total-credits').innerText = savedTarget;
    }
    const cachedFileName = sessionStorage.getItem('fileNameCache');
    if (cachedFileName && document.getElementById('file-name-display')) {
        document.getElementById('file-name-display').innerText = "📄 已選取：" + cachedFileName;
    }
    const cachedData = sessionStorage.getItem('courseDataCache');
    if (cachedData) {
        courseData = JSON.parse(cachedData);
        if (document.getElementById('course-display')) {
            document.getElementById('course-display').style.display = "block";
            renderTable();
        }
    }
    updateStats();

    // --- 針對 map.html ---
    if (document.getElementById('current-date')) {
        const now = new Date();
        document.getElementById('current-date').innerText = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    }
    renderTodos();
    renderReminders();

    // --- 針對 threshold.html ---
    renderThresholds();
});

// ==========================================
// 3. 學習記事本邏輯 (map.html)
// ==========================================

function addTodo() {
    const input = document.getElementById('todo-input');
    if (!input) return; // 防呆
    const text = input.value.trim();
    if (text) {
        todos.push({ id: Date.now(), text: text, done: false });
        input.value = '';
        saveAndRenderTodos();
    } else {
        alert("請輸入任務內容！");
    }
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) { todo.done = !todo.done; saveAndRenderTodos(); }
}

function deleteTodo(id) {
    todos = todos.filter(t => t.id !== id);
    saveAndRenderTodos();
}

function saveAndRenderTodos() {
    localStorage.setItem('smartPlannerTodos', JSON.stringify(todos));
    renderTodos();
}

function renderTodos() {
    const list = document.getElementById('todo-list');
    if (!list) return;

    if (todos.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:20px;">目前沒有學習任務哦！</p>';
        return;
    }

    list.innerHTML = todos.map(t => `
        <div style="display:flex; align-items:center; gap:12px; padding:15px; background:var(--white); border-radius:16px; margin-bottom:10px; border:1px solid var(--primary-light); box-shadow:0 4px 10px rgba(255,183,206,0.05); transition:0.3s; ${t.done ? 'opacity:0.6; background:#fffcfd;' : ''}">
            <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTodo(${t.id})" style="transform:scale(1.3); accent-color:var(--primary); cursor:pointer;">
            <span style="flex:1; font-size:1.05rem; ${t.done ? 'text-decoration:line-through; color:var(--text-muted);' : 'color:var(--text-main); font-weight:600;'}">${t.text}</span>
            <button onclick="deleteTodo(${t.id})" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:1.1rem; transition:0.2s;" onmouseover="this.style.color='#ff85a2'" onmouseout="this.style.color='var(--text-muted)'"><i class="fas fa-trash-alt"></i></button>
        </div>
    `).join('');
}

// ==========================================
// 4. 近期提醒邏輯 (map.html)
// ==========================================

function addReminder() {
    const dateInput = document.getElementById('reminder-date');
    const textInput = document.getElementById('reminder-text');
    if (!dateInput || !textInput) return; // 防呆

    const date = dateInput.value;
    const text = textInput.value.trim();

    if (date && text) {
        reminders.push({ id: Date.now(), date: date, text: text });
        dateInput.value = ''; textInput.value = '';
        saveAndRenderReminders();
    } else {
        alert("請選擇日期並填寫提醒內容！");
    }
}

function deleteReminder(id) {
    reminders = reminders.filter(r => r.id !== id);
    saveAndRenderReminders();
}

function saveAndRenderReminders() {
    localStorage.setItem('smartPlannerReminders', JSON.stringify(reminders));
    renderReminders();
}

function renderReminders() {
    const list = document.getElementById('reminder-list');
    if (!list) return;

    if (reminders.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:20px;">目前沒有近期提醒哦！</p>';
        return;
    }

    list.innerHTML = reminders.sort((a, b) => new Date(a.date) - new Date(b.date)).map(r => `
        <div style="padding:15px; background:var(--white); border-radius:16px; margin-bottom:12px; border-left:5px solid var(--primary); box-shadow:0 4px 15px rgba(255,183,206,0.1);">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="font-weight:800; color:var(--primary); font-size:0.9rem;"><i class="far fa-calendar-alt"></i> ${r.date}</span>
                <button onclick="deleteReminder(${r.id})" style="background:none; border:none; color:var(--text-muted); cursor:pointer;"><i class="fas fa-times"></i></button>
            </div>
            <div style="margin-top:8px; color:var(--text-main); font-weight:600; font-size:1.05rem;">${r.text}</div>
        </div>
    `).join('');
}

// ==========================================
// 5. 畢業門檻邏輯 (threshold.html)
// ==========================================

function addCustomThreshold() {
    const input = document.getElementById('new-threshold-input');
    if (!input) return; // 防呆
    const text = input.value.trim();

    if (text) {
        thresholds.push({ id: Date.now(), text: text, done: false });
        input.value = '';
        saveAndRenderThresholds();
    } else {
        alert("請輸入門檻內容！");
    }
}

function toggleThreshold(id) {
    const threshold = thresholds.find(t => t.id === id);
    if (threshold) { threshold.done = !threshold.done; saveAndRenderThresholds(); }
}

function deleteThreshold(id) {
    thresholds = thresholds.filter(t => t.id !== id);
    saveAndRenderThresholds();
}

function saveAndRenderThresholds() {
    localStorage.setItem('smartPlannerThresholds', JSON.stringify(thresholds));
    renderThresholds();
}

function renderThresholds() {
    const list = document.getElementById('threshold-list');
    const percentElem = document.getElementById('threshold-percent');
    const pendingElem = document.getElementById('pending-count');

    if (!list) return;

    let completed = 0;
    list.innerHTML = thresholds.map(t => {
        if (t.done) completed++;
        return `
        <div style="display:flex; align-items:center; gap:15px; padding:18px 20px; background:var(--white); border-radius:18px; margin-bottom:12px; box-shadow:0 4px 15px rgba(255,183,206,0.1); border:1px solid var(--primary-light); transition:0.3s; ${t.done ? 'opacity:0.7; background:#fffcfd;' : ''}">
            <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleThreshold(${t.id})" style="transform:scale(1.4); accent-color:var(--primary); cursor:pointer;">
            <span style="flex:1; font-size:1.15rem; ${t.done ? 'text-decoration:line-through; color:var(--text-muted);' : 'color:var(--text-main); font-weight:700;'}">${t.text}</span>
            <button onclick="deleteThreshold(${t.id})" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:1.2rem; transition:0.2s;" onmouseover="this.style.color='#ff85a2'" onmouseout="this.style.color='var(--text-muted)'"><i class="fas fa-trash-alt"></i></button>
        </div>
        `;
    }).join('');

    if (percentElem && pendingElem) {
        const total = thresholds.length;
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
        percentElem.innerText = percent + '%';
        pendingElem.innerText = total - completed;
    }
}

// ==========================================
// 6. 課程規劃與 Excel 分析邏輯 (index.html)
// ==========================================

function updateFileName() {
    const fileInput = document.getElementById('courseFile');
    const nameDisplay = document.getElementById('file-name-display');
    if (fileInput && fileInput.files.length > 0) {
        const name = fileInput.files[0].name;
        nameDisplay.innerText = "📄 已選取：" + name;
        sessionStorage.setItem('fileNameCache', name);
    }
}

function updateTargetCredits() {
    const totalElem = document.getElementById('total-credits');
    if (!totalElem) return;
    let newTarget = parseFloat(totalElem.innerText);
    if (isNaN(newTarget) || newTarget <= 0) {
        newTarget = 128;
        totalElem.innerText = "128";
    }
    localStorage.setItem('customTargetCredits', newTarget);
    updateStats();
}

function updateStats() {
    const earned = courseData.filter(c => completedCourses.includes(`${c.year}-${c.semester}-${c.name}`)).reduce((s, c) => s + parseFloat(c.credit), 0);
    const target = parseFloat(localStorage.getItem('customTargetCredits')) || 128;

    if (document.getElementById('earned-credits')) document.getElementById('earned-credits').innerText = earned;
    if (document.getElementById('remaining-credits')) document.getElementById('remaining-credits').innerText = Math.max(target - earned, 0);

    const percent = Math.min(Math.round((earned / target) * 100), 100);
    if (document.getElementById('progress-text')) {
        document.getElementById('progress-text').innerText = `已完成學分：${percent}%`;
    }
    updateChart(earned, target);
}

function updateChart(earned, target) {
    const ctx = document.getElementById('creditChart');
    if (!ctx) return;
    const data = {
        labels: ['已獲', '剩餘'],
        datasets: [{ data: [earned, Math.max(target - earned, 0)], backgroundColor: ['#ffb7ce', '#fff5f8'], borderWidth: 0 }]
    };
    if (myChart) {
        myChart.data = data; myChart.update();
    } else {
        myChart = new Chart(ctx, { type: 'doughnut', data: data, options: { cutout: '80%', plugins: { legend: { display: false } }, maintainAspectRatio: false } });
    }
}

async function handleFileUpload() {
    const fileInput = document.getElementById('courseFile');
    if (!fileInput.files[0]) {
        alert('請先選擇 Excel 檔案');
        return;
    }

    const btn = document.getElementById('analyze-btn');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 分析中...';

    const formData = new FormData();
    formData.append('course_file', fileInput.files[0]);

    try {
        const res = await fetch('parser.php', { method: 'POST', body: formData });
        const result = await res.json();
        if (result.error) throw new Error(result.error);

        courseData = result;
        sessionStorage.setItem('courseDataCache', JSON.stringify(courseData));
        document.getElementById('course-display').style.display = "block";
        renderTable();
        alert('課程資料分析完成！');
    } catch (err) {
        alert(`解析失敗：${err.message}`);
    } finally {
        btn.innerHTML = '啟動智慧分析';
    }
}

function renderTable() {
    const body = document.getElementById('courseBody');
    if (!body) return;
    body.innerHTML = courseData.map(c => {
        const id = `${c.year}-${c.semester}-${c.name}`;
        const isDone = completedCourses.includes(id);
        return `
            <tr style="${isDone ? 'opacity:0.6; background: #fffcfd;' : ''}">
                <td style="padding: 10px;"><input type="checkbox" onchange="toggleCourse('${id}')" ${isDone ? 'checked' : ''} style="transform:scale(1.2); accent-color:var(--primary);"></td>
                <td style="padding: 10px;">${c.year}-${c.semester}</td>
                <td style="padding: 10px;">${c.type}</td>
                <td style="padding: 10px; font-weight:600;">${c.name}</td>
                <td style="padding: 10px;">${c.credit}</td>
            </tr>`;
    }).join('');
    updateStats();
}

function toggleCourse(id) {
    const idx = completedCourses.indexOf(id);
    if (idx === -1) completedCourses.push(id); else completedCourses.splice(idx, 1);
    localStorage.setItem('completedCourses', JSON.stringify(completedCourses));
    renderTable();
}

function saveName() {
    const nameElem = document.getElementById('user-name');
    if (nameElem) localStorage.setItem('userName', nameElem.innerText.trim());
}