let courseData = [];
let completedCourses = JSON.parse(localStorage.getItem('completedCourses')) || [];
let myChart = null;

document.addEventListener('DOMContentLoaded', () => {
    // 1. 恢復自定義門檻[cite: 7]
    const savedTarget = localStorage.getItem('customTargetCredits');
    if (savedTarget && document.getElementById('total-credits')) {
        document.getElementById('total-credits').innerText = savedTarget;
    }

    // 2. 恢復檔名顯示[cite: 11]
    const cachedFileName = sessionStorage.getItem('fileNameCache');
    if (cachedFileName && document.getElementById('file-name-display')) {
        document.getElementById('file-name-display').innerText = "📄 已選取：" + cachedFileName;
    }

    // 3. 恢復資料[cite: 7]
    const cachedData = sessionStorage.getItem('courseDataCache');
    if (cachedData) {
        courseData = JSON.parse(cachedData);
        if (document.getElementById('course-display')) {
            document.getElementById('course-display').style.display = "block";
            renderTable();
        }
    }
    updateStats();
});

// 即時顯示選取檔名[cite: 11]
function updateFileName() {
    const fileInput = document.getElementById('courseFile');
    const nameDisplay = document.getElementById('file-name-display');
    if (fileInput.files.length > 0) {
        const name = fileInput.files[0].name;
        nameDisplay.innerText = "📄 已選取：" + name;
        sessionStorage.setItem('fileNameCache', name);
    }
}

// 處理自定義門檻修改[cite: 7]
function updateTargetCredits() {
    const totalElem = document.getElementById('total-credits');
    let newTarget = parseFloat(totalElem.innerText);
    if (isNaN(newTarget) || newTarget <= 0) { newTarget = 128; totalElem.innerText = "128"; }
    localStorage.setItem('customTargetCredits', newTarget);
    updateStats();
}

function updateStats() {
    const earned = courseData.filter(c => completedCourses.includes(`${c.year}-${c.semester}-${c.name}`)).reduce((s, c) => s + parseFloat(c.credit), 0);
    const target = parseFloat(localStorage.getItem('customTargetCredits')) || 128;

    document.getElementById('earned-credits').innerText = earned;
    document.getElementById('remaining-credits').innerText = Math.max(target - earned, 0);

    const percent = Math.min(Math.round((earned / target) * 100), 100);
    if (document.getElementById('progress-text')) document.getElementById('progress-text').innerText = `已完成學分：${percent}%`;

    updateChart(earned, target); // 重繪圖表[cite: 7]
}

function updateChart(earned, target) {
    const ctx = document.getElementById('creditChart');
    if (!ctx) return;
    const data = {
        labels: ['已獲', '剩餘'],
        datasets: [{ data: [earned, Math.max(target - earned, 0)], backgroundColor: ['#ffb7ce', '#fff5f8'], borderWidth: 0 }]
    };
    if (myChart) { myChart.data = data; myChart.update(); }
    else { myChart = new Chart(ctx, { type: 'doughnut', data: data, options: { cutout: '80%', plugins: { legend: { display: false } }, maintainAspectRatio: false } }); }
}

async function handleFileUpload() {
    const fileInput = document.getElementById('courseFile');
    if (!fileInput.files[0]) return;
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
    } catch (err) { Swal.fire('錯誤', err.message, 'error'); }
}

function renderTable() {
    const body = document.getElementById('courseBody');
    if (!body) return;
    body.innerHTML = courseData.map(c => {
        const id = `${c.year}-${c.semester}-${c.name}`;
        const isDone = completedCourses.includes(id);
        return `<tr style="${isDone ? 'opacity:0.6;' : ''}">
            <td><input type="checkbox" onchange="toggleCourse('${id}')" ${isDone ? 'checked' : ''}></td>
            <td>${c.year}-${c.semester}</td><td>${c.type}</td><td style="font-weight:600;">${c.name}</td><td>${c.credit}</td>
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

function saveName() { localStorage.setItem('userName', document.getElementById('user-name').innerText.trim()); }