import { requireAuth, logout } from './auth.js';
import { listenToEvents, saveEvent, updateEvent, deleteEvent, uploadFile } from './events.js';
import { renderCalendar } from './calendar.js';

requireAuth('admin');

// Tema Oscuro
const btnThemeToggle = document.getElementById('btnThemeToggle');
if (localStorage.getItem('theme') === 'dark') { document.body.classList.add('dark-mode'); if(btnThemeToggle) btnThemeToggle.textContent = '☀️ Claro'; }
btnThemeToggle?.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    if (document.body.classList.contains('dark-mode')) { localStorage.setItem('theme', 'dark'); btnThemeToggle.textContent = '☀️ Claro'; } 
    else { localStorage.setItem('theme', 'light'); btnThemeToggle.textContent = '🌙 Oscuro'; }
});

let currentDate = new Date();
let currentView = 'month';
let allEvents = [];
let selectedDateForModal = null;
let copiedEvents = []; let targetBulkDates = []; 

updateUI();
listenToEvents((events) => { allEvents = events; updateUI(); });
function updateUI() { renderCalendar(currentDate, currentView, allEvents, openDayModal); }

document.getElementById('viewSelect')?.addEventListener('change', (e) => { currentView = e.target.value; updateUI(); });
document.getElementById('btnPrev')?.addEventListener('click', () => { moveDate(-1); });
document.getElementById('btnNext')?.addEventListener('click', () => { moveDate(1); });
document.getElementById('btnLogout')?.addEventListener('click', logout);
function moveDate(dir) {
    if (currentView === 'month') currentDate.setMonth(currentDate.getMonth() + dir);
    else if (currentView === 'week') currentDate.setDate(currentDate.getDate() + (7 * dir));
    else if (currentView === 'day') currentDate.setDate(currentDate.getDate() + dir);
    updateUI();
}

function formatTimeDisplay(evt) {
    let t = '';
    if (evt.hasStartTime && evt.startTime) t += `Inicio: ${evt.startTime}`;
    if (evt.hasEndTime && evt.endTime) t += (t ? ' | ' : '') + `Fin: ${evt.endTime}`;
    return t || 'Sin hora específica';
}

const dayEventsModal = document.getElementById('dayEventsModal');
const eventFormModal = document.getElementById('eventFormModal');
const eventForm = document.getElementById('eventForm');
const btnOpenBulkPaste = document.getElementById('btnOpenBulkPaste');

function openDayModal(dateString, dateObj, dayEvents) {
    selectedDateForModal = dateString;
    const title = document.getElementById('dayModalTitle');
    if(title) title.textContent = `Actividades: ${dateObj.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}`;
    const list = document.getElementById('dayEventsList'); 
    if(!list) return;
    list.innerHTML = '';
    
    if (dayEvents.length === 0) { list.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No hay actividades.</p>'; } 
    else {
        dayEvents.forEach(evt => {
            const timeStr = formatTimeDisplay(evt);
            const categoryLabel = evt.type ? `[${evt.type}]` : '[Evento]';
            
            const item = document.createElement('div'); item.className = 'event-item'; item.style.borderLeft = `5px solid ${evt.color || '#4f46e5'}`; item.style.flexDirection = 'column'; item.style.alignItems = 'flex-start';
            let fileHTML = evt.fileUrl ? `<a href="${evt.fileUrl}" target="_blank" style="color: var(--primary-color); font-size: 0.85rem; margin-top: 5px; display: inline-block;">📎 Abrir Adjunto</a>` : '';
            item.innerHTML = `
                <div style="width: 100%; display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; gap: 10px; align-items: center;">
                        <input type="checkbox" class="event-checkbox" value="${evt.id}">
                        <div class="event-info"><strong style="color: ${evt.color || '#4f46e5'}">${categoryLabel} ${evt.title}</strong><span>⏱️ ${timeStr}</span></div>
                    </div>
                    <div class="event-actions"><button class="btn-edit" data-id="${evt.id}">Editar</button><button class="btn-danger day-del-btn" data-id="${evt.id}">Borrar</button></div>
                </div>${evt.description ? `<p style="font-size: 0.9rem; margin-top: 8px; color: var(--text-muted);">${evt.description}</p>` : ''}${fileHTML}`;
            list.appendChild(item);
        });

        list.querySelectorAll('.day-del-btn').forEach(btn => btn.addEventListener('click', (e) => { 
            if (confirm('¿Deseas eliminar esta actividad?')) { deleteEvent(e.target.dataset.id); dayEventsModal?.classList.add('hidden'); }
        }));
        list.querySelectorAll('.btn-edit').forEach(btn => btn.addEventListener('click', (e) => { openEventForm(allEvents.find(ev => ev.id === e.target.dataset.id)); }));
    }
    dayEventsModal?.classList.remove('hidden');
}

// Copiado Masivo
document.getElementById('btnCopySelected')?.addEventListener('click', () => {
    const checkboxes = document.getElementById('dayEventsList')?.querySelectorAll('.event-checkbox:checked');
    if(!checkboxes || checkboxes.length === 0) return alert("Selecciona al menos una actividad.");
    copiedEvents = Array.from(checkboxes).map(cb => allEvents.find(e => e.id === cb.value));
    btnOpenBulkPaste?.classList.remove('hidden'); dayEventsModal?.classList.add('hidden');
    alert(`✅ Copiaste ${copiedEvents.length} actividad(es).`);
});
document.getElementById('btnCloseDayModal')?.addEventListener('click', () => dayEventsModal?.classList.add('hidden'));

// CONECTANDO BOTONES DE AGREGAR AL FORMULARIO
document.getElementById('btnAddEvent')?.addEventListener('click', () => openEventForm());
document.getElementById('btnAddEventFromDay')?.addEventListener('click', () => openEventForm());
document.getElementById('btnCancelForm')?.addEventListener('click', () => eventFormModal?.classList.add('hidden'));

// Pegado Masivo
const bulkPasteModal = document.getElementById('bulkPasteModal');
btnOpenBulkPaste?.addEventListener('click', () => {
    if(copiedEvents.length === 0) return; 
    const countEl = document.getElementById('bulkCopiedCount');
    if(countEl) countEl.textContent = copiedEvents.length;
    targetBulkDates = []; renderBulkDatesList(); bulkPasteModal?.classList.remove('hidden');
});
document.getElementById('btnCancelBulkPaste')?.addEventListener('click', () => bulkPasteModal?.classList.add('hidden'));
document.getElementById('btnAddBulkDate')?.addEventListener('click', () => {
    const d = document.getElementById('bulkDateInput')?.value; if(!d || targetBulkDates.includes(d)) return;
    targetBulkDates.push(d); document.getElementById('bulkDateInput').value = ''; renderBulkDatesList();
});
function renderBulkDatesList() {
    const list = document.getElementById('bulkDatesList'); if(!list) return;
    list.innerHTML = '';
    targetBulkDates.forEach(dateStr => {
        const li = document.createElement('li'); li.innerHTML = `<span>📅 ${dateStr}</span> <button data-date="${dateStr}">X</button>`; list.appendChild(li);
    });
    list.querySelectorAll('button').forEach(btn => { btn.addEventListener('click', (e) => { targetBulkDates = targetBulkDates.filter(d => d !== e.target.dataset.date); renderBulkDatesList(); }); });
}
document.getElementById('btnConfirmBulkPaste')?.addEventListener('click', async () => {
    if(targetBulkDates.length === 0) return alert("Añade fechas de destino.");
    const btnConfirm = document.getElementById('btnConfirmBulkPaste');
    if(btnConfirm) { btnConfirm.disabled = true; btnConfirm.textContent = "Pegando..."; }
    
    for (const dateStr of targetBulkDates) {
        for (const evt of copiedEvents) {
            const newEventData = { ...evt }; delete newEventData.id;
            newEventData.date = dateStr; newEventData.hasEndDate = false; newEventData.endDate = ''; 
            newEventData.datetime = `${dateStr}T12:00`; 
            await saveEvent(newEventData);
        }
    }
    alert("✅ Pegado completado."); bulkPasteModal?.classList.add('hidden');
    if(btnConfirm) { btnConfirm.disabled = false; btnConfirm.textContent = "Pegar Todo"; }
    targetBulkDates = []; copiedEvents = []; btnOpenBulkPaste?.classList.add('hidden');
});

// Borrado Masivo
const bulkDeleteModal = document.getElementById('bulkDeleteModal');
document.getElementById('btnOpenBulkDelete')?.addEventListener('click', () => {
    const list = document.getElementById('bulkDeleteList'); if(!list) return;
    list.innerHTML = '';
    if(allEvents.length === 0) { list.innerHTML = '<p style="text-align:center; color: var(--text-muted);">No hay actividades registradas.</p>'; } else {
        const sortedEvents = [...allEvents].sort((a, b) => new Date(a.date) - new Date(b.date));
        sortedEvents.forEach(evt => {
            const timeStr = formatTimeDisplay(evt);
            const item = document.createElement('div'); item.className = 'event-item'; item.style.borderLeft = `5px solid ${evt.color || '#4f46e5'}`;
            item.innerHTML = `<div style="display: flex; gap: 10px; align-items: center;"><input type="checkbox" class="bulk-delete-checkbox" value="${evt.id}"><div><strong style="color: ${evt.color || '#4f46e5'}; font-size: 1rem;">[${evt.type || 'Evento'}] ${evt.title}</strong><span style="font-size: 0.8rem; color: var(--text-muted);">📅 ${evt.date} | ${timeStr}</span></div></div>`;
            list.appendChild(item);
        });
    }
    bulkDeleteModal?.classList.remove('hidden');
});
document.getElementById('btnCancelBulkDelete')?.addEventListener('click', () => bulkDeleteModal?.classList.add('hidden'));
document.getElementById('btnConfirmBulkDelete')?.addEventListener('click', async () => {
    const checkboxes = document.getElementById('bulkDeleteList')?.querySelectorAll('.bulk-delete-checkbox:checked');
    if(!checkboxes || checkboxes.length === 0) return alert("Selecciona elementos a borrar.");
    
    if(confirm(`¿Estás 100% seguro de eliminar definitivamente ${checkboxes.length} actividades?`)) {
        const btnConfirmDel = document.getElementById('btnConfirmBulkDelete');
        if(btnConfirmDel) { btnConfirmDel.disabled = true; btnConfirmDel.textContent = "Borrando..."; }
        for (const cb of checkboxes) await deleteEvent(cb.value);
        bulkDeleteModal?.classList.add('hidden');
        if(btnConfirmDel) { btnConfirmDel.disabled = false; btnConfirmDel.textContent = "Confirmar Eliminación"; }
    }
});

// Tareas
const tasksModal = document.getElementById('tasksModal');
document.getElementById('btnOpenTasks')?.addEventListener('click', () => {
    const list = document.getElementById('tasksList'); if(!list) return;
    list.innerHTML = '';
    const tareas = allEvents.filter(e => e.type === 'Tareas' || e.title === 'Tareas');
    
    if(tareas.length === 0) { list.innerHTML = '<p style="text-align:center; color: var(--text-muted);">No hay Tareas registradas en el calendario.</p>'; } 
    else {
        tareas.forEach(evt => {
            const endStr = evt.hasEndDate ? ` | Entrega: ${evt.endDate}` : '';
            const dateDisplay = `📅 Envío: ${evt.date}${endStr}`;
            const timeDisplay = formatTimeDisplay(evt);
            
            const item = document.createElement('div'); item.className = 'event-item'; item.style.borderLeft = `5px solid ${evt.color || '#4f46e5'}`; item.style.flexDirection = 'column'; item.style.alignItems = 'flex-start';
            let fileHTML = evt.fileUrl ? `<a href="${evt.fileUrl}" target="_blank" style="color: var(--primary-color); font-size: 0.85rem; margin-top: 5px; display: inline-block;">📎 Abrir Material Adjunto</a>` : '';
            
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
    tasksModal?.classList.remove('hidden');
});
document.getElementById('btnCloseTasks')?.addEventListener('click', () => tasksModal?.classList.add('hidden'));

// ==========================================
// FORMULARIO Y PROTECCIÓN DE ERRORES
// ==========================================
const typeSelect = document.getElementById('eventType');
const customTypeInput = document.getElementById('eventCustomType');

// El campo especificar solo se activa con "Otros"
if (typeSelect) {
    typeSelect.addEventListener('change', () => {
        if (typeSelect.value === 'Otros') { 
            if(customTypeInput) { customTypeInput.classList.remove('hidden'); customTypeInput.required = true; }
        } else { 
            if(customTypeInput) { customTypeInput.classList.add('hidden'); customTypeInput.required = false; customTypeInput.value = ''; }
        }
    });
}

// Protección al conectar los Checkboxes de Horarios
function setupToggle(cbId, containerId, inputId) {
    const cb = document.getElementById(cbId); const container = document.getElementById(containerId); const input = document.getElementById(inputId);
    if(cb && container && input) {
        cb.addEventListener('change', () => {
            if(cb.checked) { container.classList.remove('hidden'); input.required = true; } 
            else { container.classList.add('hidden'); input.required = false; input.value = ''; }
        });
    }
}
setupToggle('hasEndDate', 'endDateContainer', 'eventEndDate');
setupToggle('hasStartTime', 'startTimeContainer', 'eventStartTime');
setupToggle('hasEndTime', 'endTimeContainer', 'eventEndTime');

document.getElementById('eventDesc')?.addEventListener('input', function() {
    const text = this.value.trim(); const words = text === "" ? 0 : text.split(/\s+/).length;
    const wordCountLabel = document.getElementById('wordCount');
    if(wordCountLabel) wordCountLabel.textContent = `${words} / 500`;
    if (words > 500) { this.value = text.split(/\s+/).slice(0, 500).join(" "); if(wordCountLabel) wordCountLabel.textContent = `500 / 500`; }
});

// Función central para abrir el formulario a prueba de errores
function openEventForm(eventData = null) {
    try {
        if(eventForm) eventForm.reset(); 
        const idInput = document.getElementById('eventId'); if(idInput) idInput.value = ''; 
        const wcLabel = document.getElementById('wordCount'); if(wcLabel) wcLabel.textContent = `0 / 500`; 
        const fileStatus = document.getElementById('currentFileStatus'); if(fileStatus) fileStatus.textContent = '';
        
        if(customTypeInput) { customTypeInput.classList.add('hidden'); customTypeInput.required = false; }
        
        // Reset visual Checks
        ['hasEndDate', 'hasStartTime', 'hasEndTime'].forEach(id => { 
            const el = document.getElementById(id); if(el) { el.checked = false; el.dispatchEvent(new Event('change')); }
        });

        if (eventData) {
            if(idInput) idInput.value = eventData.id; 
            const titleModal = document.getElementById('formModalTitle'); if(titleModal) titleModal.textContent = 'Editar Actividad';
            
            if (typeSelect) {
                const knownTypes = Array.from(typeSelect.options).map(o => o.value);
                if(eventData.type && knownTypes.includes(eventData.type)) { typeSelect.value = eventData.type; } 
                else if (eventData.type) { typeSelect.value = 'Otros'; if(customTypeInput) { customTypeInput.value = eventData.type; customTypeInput.classList.remove('hidden'); customTypeInput.required = true; } } 
                else { typeSelect.value = 'Otros'; if(customTypeInput) { customTypeInput.value = 'Evento antiguo'; customTypeInput.classList.remove('hidden'); customTypeInput.required = true; } }
            }
            
            const titleInp = document.getElementById('eventTitle'); if(titleInp) titleInp.value = eventData.title || ''; 
            const descInp = document.getElementById('eventDesc'); if(descInp) descInp.value = eventData.description || ''; 
            const colorInp = document.getElementById('eventColor'); if(colorInp) colorInp.value = eventData.color || '#4f46e5';
            const dateInp = document.getElementById('eventDate'); if(dateInp) dateInp.value = eventData.date || ''; 

            if (eventData.hasEndDate) { const el = document.getElementById('hasEndDate'); if(el){ el.checked = true; el.dispatchEvent(new Event('change')); } const eDate = document.getElementById('eventEndDate'); if(eDate) eDate.value = eventData.endDate; }
            if (eventData.hasStartTime) { const el = document.getElementById('hasStartTime'); if(el){ el.checked = true; el.dispatchEvent(new Event('change')); } const sTime = document.getElementById('eventStartTime'); if(sTime) sTime.value = eventData.startTime; }
            if (eventData.hasEndTime) { const el = document.getElementById('hasEndTime'); if(el){ el.checked = true; el.dispatchEvent(new Event('change'));} const eTime = document.getElementById('eventEndTime'); if(eTime) eTime.value = eventData.endTime; }

            if (eventData.fileUrl && fileStatus) fileStatus.textContent = '(Ya hay un archivo adjunto)';
        } else {
            const titleModal = document.getElementById('formModalTitle'); if(titleModal) titleModal.textContent = 'Nueva Actividad';
            const dateInp = document.getElementById('eventDate'); if (selectedDateForModal && dateInp) { dateInp.value = selectedDateForModal; }
        }
    } catch(err) {
        console.error("Error al preparar formulario:", err);
    }
    
    // Forzamos abrir el modal independientemente de errores
    if(eventFormModal) eventFormModal.classList.remove('hidden'); 
    if(dayEventsModal) dayEventsModal.classList.add('hidden');
}

if(eventForm) {
    eventForm.addEventListener('submit', async (e) => {
        e.preventDefault(); const btnSave = document.getElementById('btnSaveForm'); const fileInput = document.getElementById('eventFile'); const file = fileInput ? (fileInput.files.length > 0 ? fileInput.files[0] : null) : null;
        if (file && file.size > 26214400) return alert("El archivo pesa más de 25 MB.");
        
        if(btnSave) { btnSave.textContent = "Guardando..."; btnSave.disabled = true; }
        try {
            let fileUrl = null; if (file) fileUrl = await uploadFile(file);
            
            let finalType = typeSelect ? typeSelect.value : 'Evento';
            if(finalType === 'Otros' && customTypeInput) finalType = customTypeInput.value;

            const dateInp = document.getElementById('eventDate'); const dDate = dateInp ? dateInp.value : new Date().toISOString().split('T')[0];
            
            const hasEnd = document.getElementById('hasEndDate') ? document.getElementById('hasEndDate').checked : false;
            const hasStart = document.getElementById('hasStartTime') ? document.getElementById('hasStartTime').checked : false;
            const hasEndT = document.getElementById('hasEndTime') ? document.getElementById('hasEndTime').checked : false;

            const data = { 
                type: finalType, 
                title: document.getElementById('eventTitle') ? document.getElementById('eventTitle').value : 'Sin título', 
                description: document.getElementById('eventDesc') ? document.getElementById('eventDesc').value : '', 
                color: document.getElementById('eventColor') ? document.getElementById('eventColor').value : '#4f46e5',
                date: dDate,
                hasEndDate: hasEnd, endDate: hasEnd ? document.getElementById('eventEndDate').value : '',
                hasStartTime: hasStart, startTime: hasStart ? document.getElementById('eventStartTime').value : '',
                hasEndTime: hasEndT, endTime: hasEndT ? document.getElementById('eventEndTime').value : '',
                datetime: `${dDate}T12:00` 
            };
            const idInput = document.getElementById('eventId'); const id = idInput ? idInput.value : ''; 
            if (fileUrl) data.fileUrl = fileUrl; 
            
            if (id) await updateEvent(id, data); else await saveEvent(data);
            if(eventFormModal) eventFormModal.classList.add('hidden');
        } catch (error) { alert("Error al guardar."); } finally { if(btnSave) { btnSave.textContent = "Guardar"; btnSave.disabled = false; } }
    });
}