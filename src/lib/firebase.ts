import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCmsMTAooMvQQ8ABcbe6TwgLxQltFSu1Ig",
  authDomain: "shivamproject-288ca.firebaseapp.com",
  projectId: "shivamproject-288ca",
  storageBucket: "shivamproject-288ca.firebasestorage.app",
  messagingSenderId: "1060221387669",
  appId: "1:1060221387669:web:bdd0650aa372c9af3d6c9c",
  measurementId: "G-Y2T9Q2SF02"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
