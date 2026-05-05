import { db } from './firebase-config.js';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

const eventsCollection = collection(db, 'events');

const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/db2pcykq3/auto/upload"; 
const CLOUDINARY_UPLOAD_PRESET = "archivos_general"; 

export function listenToEvents(callback) {
    onSnapshot(eventsCollection, (snapshot) => {
        const events = [];
        snapshot.forEach((doc) => {
            events.push({ id: doc.id, ...doc.data() });
        });
        callback(events);
    });
}

export async function uploadFile(file) {
    if (!file) return null;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    try {
        const response = await fetch(CLOUDINARY_URL, { method: 'POST', body: formData });
        const data = await response.json();
        if (data.secure_url) return data.secure_url; 
        else throw new Error(data.error.message);
    } catch (error) { throw error; }
}

export async function saveEvent(eventData) {
    try { await addDoc(eventsCollection, eventData); } 
    catch (e) { console.error(e); }
}

export async function updateEvent(id, updatedData) {
    try { await updateDoc(doc(db, 'events', id), updatedData); } 
    catch (e) { console.error(e); }
}

export async function deleteEvent(id) {
    try { await deleteDoc(doc(db, 'events', id)); } 
    catch (e) { console.error(e); }
}