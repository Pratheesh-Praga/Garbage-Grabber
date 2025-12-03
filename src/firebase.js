import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCb9Y2XJXUZKM751EjjwYUSm_Lx9NNjfl0",
  authDomain: "garbage-grabber-21273.firebaseapp.com",
  projectId: "garbage-grabber-21273",
  storageBucket: "garbage-grabber-21273.firebasestorage.app",
  messagingSenderId: "171743710188",
  appId: "1:171743710188:web:8f7c6885996906133e8ec9",
  measurementId: "G-CRQ7B9PMHM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);

// analytics can fail in some environments (SSR) - guard it
let analytics = null;
try {
  analytics = getAnalytics(app);
} catch (e) {
  // ignore if analytics not available
  // console.warn("Analytics not available:", e);
}

export { app, db, storage, auth, analytics };

