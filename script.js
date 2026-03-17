const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');
const ghost = document.getElementById('ghost-cursor');
const textContainer = document.getElementById('text-input-container');
const textarea = document.getElementById('active-textarea');

let currentTool = 'pen';
let isDrawing = false;
let points = [];
let currentColor = '#c5a059';
let currentStamp = '💀';
let currentImage = null;
let undoStack = [];

function saveState() {
    if (undoStack.length >= 10) undoStack.shift();
    undoStack.push(canvas.toDataURL());
}

function undo() {
    if (undoStack.length === 0) return;
    const previousState = undoStack.pop();
    const img = new Image();
    img.onload = () => {
        ctx.clearRect(0, 0, 750, 1050);
        ctx.drawImage(img, 0, 0);
    };
    img.src = previousState;
}

function setTool(tool) {
    currentTool = tool;
    document.querySelectorAll('.btn-tool').forEach(b => b.classList.remove('active'));
    document.getElementById('btn-' + tool).classList.add('active');
    document.getElementById('stamp-settings').style.display = tool === 'stamp' ? 'flex' : 'none';
    document.getElementById('pen-settings').style.display = tool === 'pen' ? 'flex' : 'none';
    if(tool !== 'text') cancelText();
}

function loadImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            currentImage = img;
            undoStack = []; 
            ctx.clearRect(0, 0, 750, 1050);
            ctx.drawImage(img, 0, 0, 750, 1050);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

canvas.addEventListener('mousedown', (e) => {
    if (currentTool === 'pen') {
        saveState();
        isDrawing = true;
        points = [{ x: e.offsetX, y: e.offsetY }];
    } else if (currentTool === 'stamp') {
        saveState();
        placeStamp(e.offsetX, e.offsetY);
    } else if (currentTool === 'text') {
        openTextBox(e.offsetX, e.offsetY);
    }
});

canvas.addEventListener('mousemove', (e) => {
    updateGhost(e);
    if (!isDrawing) return;
    points.push({ x: e.offsetX, y: e.offsetY });
    drawSmooth();
});

window.addEventListener('mouseup', () => { isDrawing = false; points = []; });

function drawSmooth() {
    if (points.length < 2) return;
    ctx.beginPath();
    const size = document.getElementById('size-slider').value;
    const type = document.getElementById('pen-type').value;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = currentColor;
    ctx.globalAlpha = (type === 'marker') ? 0.3 : 1.0;
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 2; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2;
        const yc = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    ctx.stroke();
    ctx.globalAlpha = 1.0;
}

function updateGhost(e) {
    ghost.style.display = (currentTool === 'stamp') ? 'block' : 'none';
    ghost.style.left = e.offsetX + 'px';
    ghost.style.top = e.offsetY + 'px';
    ghost.innerText = (currentStamp === 'COIN') ? "🪙" : currentStamp;
    ghost.style.fontSize = document.getElementById('size-slider').value + 'px';
}

function placeStamp(x, y) {
    const size = parseInt(document.getElementById('size-slider').value);
    if (currentStamp === 'COIN') {
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.fillStyle = "#FFD700";
        ctx.fill();
        ctx.strokeStyle = "#B8860B";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#B8860B";
        ctx.font = `bold ${size / 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("$", x, y);
    } else {
        ctx.font = `${size}px serif`;
        ctx.fillStyle = currentColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(currentStamp, x, y);
    }
}

function openTextBox(x, y) {
    textContainer.style.display = 'flex';
    textContainer.style.left = x + 'px';
    textContainer.style.top = y + 'px';
    textarea.style.fontSize = document.getElementById('size-slider').value + 'px';
    textarea.style.color = currentColor;
    textarea.focus();
}

let isDraggingText = false;
let textOffset = { x: 0, y: 0 };
textContainer.addEventListener('mousedown', (e) => {
    if (e.target === textContainer) {
        isDraggingText = true;
        textOffset.x = e.clientX - textContainer.offsetLeft;
        textOffset.y = e.clientY - textContainer.offsetTop;
    }
});
window.addEventListener('mousemove', (e) => {
    if (isDraggingText) {
        textContainer.style.left = (e.clientX - textOffset.x) + 'px';
        textContainer.style.top = (e.clientY - textOffset.y) + 'px';
    }
});
window.addEventListener('mouseup', () => isDraggingText = false);

function commitText() {
    saveState();
    const size = document.getElementById('size-slider').value;
    const x = parseInt(textContainer.style.left);
    const y = parseInt(textContainer.style.top);
    ctx.font = `${size}px 'Cinzel', serif`;
    ctx.fillStyle = currentColor;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(textarea.value, x, y);
    cancelText();
}

function cancelText() {
    textContainer.style.display = 'none';
    textarea.value = '';
}

function saveImage() {
    const link = document.createElement('a');
    link.download = 'fantasy_design_pro.png';
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
}