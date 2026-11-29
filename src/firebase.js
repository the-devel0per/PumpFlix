import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyD-placeholder-api-key-for-guest",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "pumpflix.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "pumpflix",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "pumpflix.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:000000000000:web:000000000000",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-00000000"
};

let app = null;
let auth = null;
let googleProvider = null;
let db = null;

try {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  db = getFirestore(app);
} catch (e) {
  console.warn("Firebase initialized in offline/guest mode:", e?.message);
}

export { app, auth, googleProvider, db };
