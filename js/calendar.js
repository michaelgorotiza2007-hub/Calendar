const calendarContainer = document.getElementById('calendarContainer');
const monthYearDisplay = document.getElementById('monthYearDisplay');
const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function renderCalendar(currentDate, viewMode, allEvents, onDayClick) {
    calendarContainer.innerHTML = '';
    const month = currentDate.toLocaleString('es-ES', { month: 'long' });
    const year = currentDate.getFullYear();
    monthYearDisplay.textContent = `${month.charAt(0).toUpperCase() + month.slice(1)} ${year}`;

    if (viewMode !== 'day') {
        calendarContainer.style.gridTemplateColumns = 'repeat(7, minmax(0, 1fr))';
        daysOfWeek.forEach(day => {
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day header-day';
            dayElement.textContent = day;
            calendarContainer.appendChild(dayElement);
        });
    } else {
        calendarContainer.style.gridTemplateColumns = 'minmax(0, 1fr)';
    }

    const today = new Date();
    let daysToRender = [];
    
    if (viewMode === 'month') {
        const firstDayOfMonth = new Date(year, currentDate.getMonth(), 1).getDay();
        const daysInMonth = new Date(year, currentDate.getMonth() + 1, 0).getDate();
        for (let i = 0; i < firstDayOfMonth; i++) daysToRender.push(null);
        for (let i = 1; i <= daysInMonth; i++) daysToRender.push(new Date(year, currentDate.getMonth(), i));
    } else if (viewMode === 'week') {
        const currentDay = currentDate.getDay();
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - currentDay);
        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            daysToRender.push(d);
        }
    } else if (viewMode === 'day') {
        daysToRender.push(currentDate);
    }

    daysToRender.forEach(dateObj => {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';

        if (dateObj) {
            const offset = dateObj.getTimezoneOffset() * 60000;
            const localDate = new Date(dateObj.getTime() - offset);
            const dateString = localDate.toISOString().split('T')[0];
            
            if (dateObj.toDateString() === today.toDateString()) dayDiv.classList.add('today');

            const dayNum = document.createElement('span');
            dayNum.textContent = dateObj.getDate();
            if (viewMode === 'day') dayNum.textContent = dateObj.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
            dayDiv.appendChild(dayNum);

            // Filtrar eventos multidía
            const dayEvents = allEvents.filter(e => {
                const startDate = e.date || (e.datetime ? e.datetime.split('T')[0] : '');
                const endDate = e.hasEndDate && e.endDate ? e.endDate : startDate;
                return (dateString >= startDate && dateString <= endDate);
            });

            if (dayEvents.length > 0) { dayDiv.classList.add('has-events'); }

            dayEvents.forEach(evt => {
                const badge = document.createElement('div');
                badge.className = 'event-badge';
                badge.style.backgroundColor = evt.color || '#4f46e5'; 
                
                // Formato de etiqueta: HH:MM - [Tipo] Título
                let timeStr = (evt.hasStartTime && evt.startTime) ? `${evt.startTime} - ` : '';
                let typeStr = evt.type ? `[${evt.type}] ` : '';
                badge.textContent = `${timeStr}${typeStr}${evt.title || 'Evento'}`;
                
                dayDiv.appendChild(badge);
            });

            dayDiv.addEventListener('click', () => onDayClick(dateString, dateObj, dayEvents));
        } else {
            dayDiv.style.backgroundColor = 'transparent';
            dayDiv.style.border = 'none';
            dayDiv.style.cursor = 'default';
        }
        
        calendarContainer.appendChild(dayDiv);
    });
}