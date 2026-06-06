import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

let app;
let db: any = null;
let auth: any = null;
let googleAuthProvider: any = null;
let useFirebaseSimulator = false;

// Determine if the Firebase configuration contains real credentials or placeholder data
export const checkIsFirebaseConfigured = () => {
  return (
    firebaseConfig &&
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes("placeholder") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.includes("placeholder") &&
    firebaseConfig.projectId !== "remixed-project-id"
  );
};

export const isFirebaseActive = checkIsFirebaseConfigured();

try {
  if (isFirebaseActive) {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApp();
    }
    // Set up real instances
    db = getFirestore(app);
    auth = getAuth(app);
    googleAuthProvider = new GoogleAuthProvider();
    console.log("Firebase initialized successfully with config:", firebaseConfig.projectId);
  } else {
    console.log("Firebase running in Local Fallback storage mode (placeholder config detected).");
    useFirebaseSimulator = true;
  }
} catch (error) {
  console.warn("Got Firebase initialization error, falling back to Local Storage simulator:", error);
  useFirebaseSimulator = true;
}

export { db, auth, googleAuthProvider, useFirebaseSimulator };
