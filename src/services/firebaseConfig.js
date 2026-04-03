import { initializeApp, getApps } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
    apiKey: "AIzaSyAbLHtDk_xBzLEmWE0-JQyLAk7HKIrwe8w",
    authDomain: "house-af649.firebaseapp.com",
    projectId: "house-af649",
    storageBucket: "house-af649.firebasestorage.app",
    messagingSenderId: "766915276083",
    appId: "1:766915276083:web:2abaf29cf17d2032f12246",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);

export default app;