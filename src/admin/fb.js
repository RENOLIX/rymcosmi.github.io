import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache } from 'firebase/firestore';
import { firebaseConfig } from '../firebase-config.js';

// Connexion Firebase propre au panel, séparée de celle de la boutique.
// Base en mémoire (rien de partagé entre onglets) : un onglet boutique ouvert à côté ne peut
// pas faire les lectures du panel à sa place, sans la connexion admin.
export const adminApp = initializeApp(firebaseConfig, 'rzm-admin');
export const adminAuth = getAuth(adminApp);
export const adminDb = initializeFirestore(adminApp, { localCache: memoryLocalCache() });

adminAuth.languageCode = 'fr';
adminAuth.setPersistence(browserLocalPersistence).catch(() => {});
