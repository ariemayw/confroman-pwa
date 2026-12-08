import { initializeApp } from 'firebase/app';
import { Analytics, getAnalytics, isSupported } from 'firebase/analytics';

export const firebaseConfig = {
  apiKey: 'AIzaSyDlILAu-oDQbEYAJiByeMLhDtkNIYNkojc',
  authDomain: 'ariemaycom.firebaseapp.com',
  databaseURL: 'https://ariemaycom-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'ariemaycom',
  storageBucket: 'ariemaycom.firebasestorage.app',
  messagingSenderId: '556156608874',
  appId: '1:556156608874:web:6ca479b7f947563bbdc513',
  measurementId: 'G-FEXWFX8PNH'
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);

// Guard Analytics with isSupported() so offline PWA usage or blocked environments never crash the app
export let analytics: Analytics | null = null;
isSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch(() => {
    analytics = null;
  });
