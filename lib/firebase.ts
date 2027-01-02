import { getApps, initializeApp } from "firebase/app"
import { browserLocalPersistence, browserSessionPersistence, connectAuthEmulator, getAuth, indexedDBLocalPersistence, initializeAuth } from "firebase/auth"
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore"

// These values are public by design. Access is controlled by firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyAGEFUovIV-So20yceBIrlXozsIjuSO_TA",
  authDomain: "by12-b3606.firebaseapp.com",
  projectId: "by12-b3606",
  storageBucket: "by12-b3606.firebasestorage.app",
  messagingSenderId: "19426192891",
  appId: "1:19426192891:web:d94bd2bef1286b8466ef5e",
  measurementId: "G-VQXGFCDSEL",
}

const fresh = !getApps().length
const app = fresh ? initializeApp(firebaseConfig) : getApps()[0]

// Sign-in is by email only. Leaving out the pop-up helper saves phones a Google script they would never use.
export const auth = fresh && typeof window !== "undefined" ? initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] }) : getAuth(app)
export const db = getFirestore(app)

// Local testing only: never set this on Vercel.
if (fresh && process.env.NEXT_PUBLIC_USE_EMULATORS === "1") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true })
  connectFirestoreEmulator(db, "127.0.0.1", 8080)
}

export default app
