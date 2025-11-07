// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBTCKAMNlCHREG6Qh-D0yBiT-uS7YRMCJc",
  authDomain: "mhs-cbt.firebaseapp.com",
  projectId: "mhs-cbt",
  storageBucket: "mhs-cbt.firebasestorage.app",
  messagingSenderId: "579663757211",
  appId: "1:579663757211:web:7d0a13dee0090f58326b3e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);