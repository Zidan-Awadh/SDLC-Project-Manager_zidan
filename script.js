let projects = JSON.parse(localStorage.getItem('sdlc_pro_v5')) || [];
let editingProjectId = null;

const stageColors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4', '#6366f1'];

function showModal(projectId = null) {
    editingProjectId = projectId;
    const modal = document.getElementById('setup-modal');
    const header = document.getElementById('modal-header-text');
    const nameInputGroup = document.getElementById('project-name-input-group');
    const confirmBtn = document.getElementById('modal-confirm-btn');

    document.querySelectorAll('#stages-options input[type="checkbox"]').forEach(cb => cb.checked = false);

    if (editingProjectId) {
        header.innerText = "Add More Stages";
        nameInputGroup.style.display = "none";
        confirmBtn.onclick = addStagesToExisting;
    } else {
        header.innerText = "Setup New Project";
        nameInputGroup.style.display = "block";
        document.getElementById('new-project-name').value = "";
        confirmBtn.onclick = createNewProject;
    }
    modal.style.display = 'block';
}

function hideModal() { document.getElementById('setup-modal').style.display = 'none'; }

function getSelectedStagesFromModal() {
    let selected = [];
    const checkboxes = document.querySelectorAll('#stages-options div:not(:last-child) input:checked');
    checkboxes.forEach((cb) => {
        selected.push({
            id: Date.now() + Math.random(),
            name: cb.value,
            color: stageColors[Math.floor(Math.random() * stageColors.length)],
            tasks: []
        });
    });

    const otherCheckbox = document.getElementById('other-checkbox');
    if (otherCheckbox.checked) {
        const count = parseInt(document.getElementById('other-count').value) || 1;
        for (let i = 0; i < count; i++) {
            selected.push({
                id: Date.now() + Math.random(),
                name: "Custom Stage",
                color: stageColors[Math.floor(Math.random() * stageColors.length)],
                tasks: []
            });
        }
    }
    return selected;
}

function createNewProject() {
    const name = document.getElementById('new-project-name').value || "New Project";
    const selectedStages = getSelectedStagesFromModal();
    projects.push({ id: Date.now(), title: name, stages: selectedStages });
    saveAndRefresh();
}

function addStagesToExisting() {
    const project = projects.find(p => p.id === editingProjectId);
    if (project) {
        const newStages = getSelectedStagesFromModal();
        project.stages = [...project.stages, ...newStages];
        saveAndRefresh();
    }
}

function saveAndRefresh() {
    localStorage.setItem('sdlc_pro_v5', JSON.stringify(projects));
    hideModal();
    render();
}

function updateData(pId, sId, tId, field, value) {
    const p = projects.find(x => x.id === pId);
    if (tId) {
        p.stages.find(x => x.id === sId).tasks.find(x => x.id === tId).text = value;
    } else if (sId) {
        p.stages.find(x => x.id === sId).name = value;
    } else {
        p.title = value;
    }
    localStorage.setItem('sdlc_pro_v5', JSON.stringify(projects));
}

function toggleTask(pId, sId, tId) {
    const task = projects.find(p => p.id === pId).stages.find(s => s.id === sId).tasks.find(t => t.id === tId);
    task.done = !task.done;
    saveAndRefresh();
}

function deleteTask(pId, sId, tId) {
    const s = projects.find(p => p.id === pId).stages.find(s => s.id === sId);
    s.tasks = s.tasks.filter(t => t.id !== tId);
    saveAndRefresh();
}

function deleteProject(pId) { projects = projects.filter(p => p.id !== pId); saveAndRefresh(); }
function deleteStage(pId, sId) {
    const p = projects.find(x => x.id === pId);
    p.stages = p.stages.filter(s => s.id !== sId);
    saveAndRefresh();
}
function addTask(pId, sId) {
    projects.find(x => x.id === pId).stages.find(x => x.id === sId).tasks.push({ id: Date.now(), text: "New Task", done: false });
    saveAndRefresh();
}

function render() {
    const container = document.getElementById('projects-container');
    container.innerHTML = '';

    projects.forEach(p => {
        const pProgress = calculateProjectProgress(p);
        const pDiv = document.createElement('div');
        pDiv.className = `project-card ${pProgress === 100 ? 'completed' : ''}`;
        
        pDiv.innerHTML = `
            <div class="project-header-actions">
                <span class="add-stage-link" onclick="showModal(${p.id})">+ Add Stages</span>
                <button class="x-btn" onclick="deleteProject(${p.id})">X</button>
            </div>
            <h2 contenteditable="true" onblur="updateData(${p.id}, null, null, 'title', this.innerText)">${p.title}</h2>
            <p class="percentage-text">Project Progress: ${pProgress}%</p>
            <div class="stages-list"></div>
        `;

        const stagesList = pDiv.querySelector('.stages-list');
        p.stages.forEach(s => {
            const sProgress = calculateStageProgress(s);
            const sDiv = document.createElement('div');
            sDiv.className = 'stage-box';
            sDiv.style.borderLeftColor = s.color;
            if (sProgress === 100) { sDiv.style.boxShadow = `0 0 15px ${s.color}`; sDiv.style.borderColor = s.color; }

            sDiv.innerHTML = `
                <button class="x-btn" style="float:right; width:20px; height:20px; font-size:10px" onclick="deleteStage(${p.id}, ${s.id})">X</button>
                <h3 contenteditable="true" onblur="updateData(${p.id}, ${s.id}, null, 'name', this.innerText)">${s.name}</h3>
                <p class="percentage-text">Stage Progress: ${sProgress}%</p>
                <div class="tasks-list"></div>
                <button class="main-btn" style="padding: 5px 10px; font-size:11px" onclick="addTask(${p.id}, ${s.id})">+ Task</button>
            `;

            const tasksList = sDiv.querySelector('.tasks-list');
            s.tasks.forEach(task => {
                const taskDiv = document.createElement('div');
                taskDiv.className = `task-item ${task.done ? 'done' : ''}`;
                taskDiv.innerHTML = `
                    <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${p.id}, ${s.id}, ${task.id})">
                    <span contenteditable="true" onblur="updateData(${p.id}, ${s.id}, ${task.id}, 'text', this.innerText)">${task.text}</span>
                    <button class="task-delete-btn" onclick="deleteTask(${p.id}, ${s.id}, ${task.id})">×</button>
                `;
                tasksList.appendChild(taskDiv);
            });
            stagesList.appendChild(sDiv);
        });
        container.appendChild(pDiv);
    });
}

function calculateStageProgress(s) { return s.tasks.length ? Math.round((s.tasks.filter(t => t.done).length / s.tasks.length) * 100) : 0; }
function calculateProjectProgress(p) { return p.stages.length ? Math.round((p.stages.filter(s => calculateStageProgress(s) === 100).length / p.stages.length) * 100) : 0; }

render();