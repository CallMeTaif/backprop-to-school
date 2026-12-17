// Optional cloud sync with "Sign in with Google".
//
// Leave this as `null` and the site works fully offline (progress stays in each browser).
// To turn sync on, paste the web-app config from your Firebase project here
// (Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → Config).
// These values are safe to commit: they identify the project, they are not secrets.
// Access is controlled by the security rules in firestore.rules. See README → "Cloud sync".
import type { FirebaseOptions } from 'firebase/app';

export const firebaseConfig: FirebaseOptions | null = null;
