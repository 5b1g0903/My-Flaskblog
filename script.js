let courseData = [];
// 讀取本地儲存的勾選狀態
let completedCourses = JSON.parse(localStorage.getItem('completedCourses')) || [];

function updateFileName() {
    const file = document.getElementById('courseFile').files[0];
    // 當使用者選好檔案後，我們才顯示自訂的檔名[cite: 6]
    document.getElementById('file-name-display').innerText = file ? `已選取：${file.name}` : "";
}

async function handleFileUpload() {
    const fileInput = document.getElementById('courseFile');
    const status = document.getElementById('file-info');
    
    if (!fileInput.files || !fileInput.files[0]) {
        alert("請先點擊按鈕選取 Excel 檔案！");
        return;
    }

    status.innerHTML = "正在解析中...";
    const formData = new FormData();
    formData.append('course_file', fileInput.files[0]);

    try {
        const response = await fetch('parser.php', { method: 'POST', body: formData });
        const data = await response.json();
        
        if (data.error) throw new Error(data.error);
        
        courseData = data;
        document.getElementById('course-display').style.display = "block";
        status.innerHTML = "匯入完成！";
        filterAndRender();
    } catch (err) {
        status.innerHTML = "讀取失敗：" + err.message;
    }
}

function toggleCourse(courseId) {
    const idx = completedCourses.indexOf(courseId);
    if (idx === -1) completedCourses.push(courseId);
    else completedCourses.splice(idx, 1);
    
    localStorage.setItem('completedCourses', JSON.stringify(completedCourses));
    updateStats();
}

function updateStats() {
    const earned = courseData
        .filter(c => completedCourses.includes(`${c.year}-${c.semester}-${c.name}`))
        .reduce((sum, c) => sum + c.credit, 0);
    const total = courseData.reduce((sum, c) => sum + c.credit, 0);

    document.getElementById('earned-credits').innerText = earned;
    document.getElementById('total-credits').innerText = total;
    document.getElementById('remaining-credits').innerText = total - earned;
}

function filterAndRender() {
    const y = document.getElementById('yearSelect').value;
    const s = document.getElementById('semSelect').value;
    const filtered = courseData.filter(c => (y === 'all' || c.year == y) && (s === 'all' || c.semester === s));

    const body = document.getElementById('courseBody');
    body.innerHTML = filtered.map(c => {
        const id = `${c.year}-${c.semester}-${c.name}`;
        const isDone = completedCourses.includes(id);
        return `
            <tr class="${isDone ? 'completed' : ''}">
                <td><input type="checkbox" onchange="toggleCourse('${id}'); this.closest('tr').classList.toggle('completed')" ${isDone ? 'checked' : ''}></td>
                <td><span class="badge-sem">${c.year}年${c.semester}</span></td>
                <td><span class="tag-type">${c.type}</span></td>
                <td>${c.name}</td>
                <td><strong>${c.credit}</strong></td>
            </tr>
        `;
    }).join('');
    updateStats();
}