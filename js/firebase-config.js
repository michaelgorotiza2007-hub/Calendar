import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// REEMPLAZA ESTO CON LA CONFIGURACIÓN DE TU PROYECTO FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyC5WwbzLNkwaFGQTq2FcbEFyJtMoomabZE",
  authDomain: "pagos-edd94.firebaseapp.com",
  projectId: "pagos-edd94",
  storageBucket: "pagos-edd94.firebasestorage.app",
  messagingSenderId: "201572143767",
  appId: "1:201572143767:web:7db031fb5f6ef10ef40fd2"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);