// Validar login en index.html
export function login(user, pass) {
    if (user === 'UPSE' && pass === 'UPSE') {
        sessionStorage.setItem('role', 'client');
        window.location.href = 'client.html';
        return true;
    } else if (user === 'MJGO' && pass === '2007') {
        sessionStorage.setItem('role', 'admin');
        window.location.href = 'admin.html';
        return true;
    }
    return false;
}

// Proteger rutas (Llamado en admin.js y client.js)
export function requireAuth(expectedRole) {
    const currentRole = sessionStorage.getItem('role');
    if (currentRole !== expectedRole) {
        window.location.href = 'index.html'; // Expulsar si no tiene permiso
    }
}

export function logout() {
    sessionStorage.removeItem('role');
    window.location.href = 'index.html';
}