import { requireAuth, logout } from './auth.js';
import { listenToEvents } from './events.js';
import { renderCalendar } from './calendar.js';

requireAuth('client'); 

const btnThemeToggle = document.getElementById('btnThemeToggle');
if (localStorage.getItem('theme') === 'dark') { document.body.classList.add('dark-mode'); btnThemeToggle.textContent = '☀️ Claro'; }
btnThemeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    if (document.body.classList.contains('dark-mode')) { localStorage.setItem('theme', 'dark'); btnThemeToggle.textContent = '☀️ Claro'; } 
    else { localStorage.setItem('theme', 'light'); btnThemeToggle.textContent = '🌙 Oscuro'; }
});

let currentDate = new Date();
let currentView = 'month';
let allEvents = [];

listenToEvents((events) => { allEvents = events; updateUI(); });
function updateUI() { renderCalendar(currentDate, currentView, allEvents, openDayModal); }

document.getElementById('viewSelect').addEventListener('change', (e) => { currentView = e.target.value; updateUI(); });
document.getElementById('btnPrev').addEventListener('click', () => { moveDate(-1); });
document.getElementById('btnNext').addEventListener('click', () => { moveDate(1); });
document.getElementById('btnLogout').addEventListener('click', logout);

function moveDate(dir) {
    if (currentView === 'month') currentDate.setMonth(currentDate.getMonth() + dir);
    else if (currentView === 'week') currentDate.setDate(currentDate.getDate() + (7 * dir));
    else if (currentView === 'day') currentDate.setDate(currentDate.getDate() + dir);
    updateUI();
}

// Helpers para Formateo Visual
function formatTimeDisplay(evt) {
    let t = '';
    if (evt.hasStartTime && evt.startTime) t += `Inicio: ${evt.startTime}`;
    if (evt.hasEndTime && evt.endTime) t += (t ? ' | ' : '') + `Fin: ${evt.endTime}`;
    return t || 'Sin hora específica';
}

const dayEventsModal = document.getElementById('dayEventsModal');

function openDayModal(dateString, dateObj, dayEvents) {
    document.getElementById('dayModalTitle').textContent = `Actividades: ${dateObj.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}`;
    const list = document.getElementById('dayEventsList'); list.innerHTML = '';
    
    if (dayEvents.length === 0) { 
        list.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No hay eventos para mostrar.</p>'; 
    } else {
        dayEvents.forEach(evt => {
            const timeStr = formatTimeDisplay(evt);
            const categoryLabel = evt.type ? `[${evt.type}]` : '[Evento]';

            const item = document.createElement('div'); item.className = 'event-item'; item.style.borderLeft = `5px solid ${evt.color || '#4f46e5'}`; item.style.flexDirection = 'column'; item.style.alignItems = 'flex-start';
            let fileHTML = evt.fileUrl ? `<a href="${evt.fileUrl}" target="_blank" style="color: var(--primary-color); font-size: 0.85rem; margin-top: 5px; display: inline-block;">📎 Abrir Adjunto</a>` : '';
            let descHTML = evt.description ? `<p style="font-size: 0.9rem; margin-top: 8px; color: var(--text-muted);">${evt.description}</p>` : '';
            item.innerHTML = `<div class="event-info" style="width: 100%;"><strong style="color: ${evt.color || '#4f46e5'}">${categoryLabel} ${evt.title}</strong><span>⏱️ ${timeStr}</span></div>${descHTML}${fileHTML}`;
            list.appendChild(item);
        });
    }
    dayEventsModal.classList.remove('hidden');
}

document.getElementById('btnCloseDayModal').addEventListener('click', () => dayEventsModal.classList.add('hidden'));

// ==========================================
// SECCIÓN TAREAS ESTUDIANTE
// ==========================================
const tasksModal = document.getElementById('tasksModal');
document.getElementById('btnOpenTasks').addEventListener('click', () => {
    const list = document.getElementById('tasksList'); list.innerHTML = '';
    const tareas = allEvents.filter(e => e.type === 'Tareas' || e.title === 'Tareas');
    
    if(tareas.length === 0) { list.innerHTML = '<p style="text-align:center; color: var(--text-muted);">Sin tareas pendientes.</p>'; } 
    else {
        tareas.forEach(evt => {
            const endStr = evt.hasEndDate ? ` | Entrega: ${evt.endDate}` : '';
            const dateDisplay = `📅 Envío: ${evt.date}${endStr}`;
            const timeDisplay = formatTimeDisplay(evt);
            
            const item = document.createElement('div'); item.className = 'event-item'; item.style.borderLeft = `5px solid ${evt.color || '#4f46e5'}`; item.style.flexDirection = 'column'; item.style.alignItems = 'flex-start';
            let fileHTML = evt.fileUrl ? `<a href="${evt.fileUrl}" target="_blank" style="color: var(--primary-color); font-size: 0.85rem; margin-top: 5px; display: inline-block;">📎 Descargar Material</a>` : '';
            
            item.innerHTML = `
                <div style="width: 100%;">
                    <strong style="color: ${evt.color || '#4f46e5'}">📌 ${evt.title}</strong>
                    <span style="font-size: 0.8rem; display:block; margin-bottom:2px; color: var(--text-main); font-weight: 600;">${dateDisplay}</span>
                    <span style="font-size: 0.8rem; display:block; margin-bottom:5px;">⏱️ ${timeDisplay}</span>
                    ${evt.description ? `<p style="font-size: 0.9rem; color: var(--text-muted); background: var(--bg-color); padding: 8px; border-radius: 6px;">${evt.description}</p>` : ''}
                    ${fileHTML}
                </div>`;
            list.appendChild(item);
        });
    }
    tasksModal.classList.remove('hidden');
});
document.getElementById('btnCloseTasks').addEventListener('click', () => tasksModal.classList.add('hidden'));