// Optional cloud sync with "Sign in with Google".
//
// Set this to `null` and the site runs fully offline (progress stays in each browser).
// The values below are the web-app config from the Firebase project
// (Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → Config).
// These values are safe to commit: they identify the project, they are not secrets.
// Access is controlled by the Firestore security rules set in the Firebase console.
import type { FirebaseOptions } from 'firebase/app';

export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyCFkkpumVTnutEj0L2Lf9-SwFY8rZ12ZQM',
  authDomain: 'backprop-to-school.firebaseapp.com',
  projectId: 'backprop-to-school',
  storageBucket: 'backprop-to-school.firebasestorage.app',
  messagingSenderId: '762603745515',
  appId: '1:762603745515:web:5e54edd66fe29317964eae',
};
