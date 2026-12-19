import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect,
  GoogleAuthProvider, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  AuthError
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { CURRICULUM } from '../data/curriculum';
import { Capacitor } from '@capacitor/core';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const getAuthErrorMessage = (error: unknown): string => {
  if (!error) return "Une erreur inconnue est survenue.";

  const authError = error as Partial<AuthError> & { message?: string };
  const code = authError.code || '';
  const message = authError.message || (typeof error === 'string' ? error : '');

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return "Email ou mot de passe incorrect. Vérifiez vos identifiants.";
    case 'auth/user-not-found':
      return "Aucun compte n'est associé à cette adresse email.";
    case 'auth/email-already-in-use':
      return "Cette adresse email est déjà utilisée. Essayez de vous connecter.";
    case 'auth/invalid-email':
      return "Format d'email invalide.";
    case 'auth/weak-password':
      return "Le mot de passe est trop court (6 caractères minimum).";
    case 'auth/missing-password':
      return "Veuillez saisir votre mot de passe.";
    case 'auth/missing-email':
      return "Veuillez saisir votre adresse email.";
    case 'auth/user-disabled':
      return "Ce compte a été désactivé. Contactez l'administrateur.";
    case 'auth/too-many-requests':
      return "Trop de tentatives échouées. Patientez quelques minutes avant de réessayer.";
    case 'auth/operation-not-allowed':
      return "Cette méthode de connexion n'est pas activée.";
    case 'auth/popup-closed-by-user':
      return "La fenêtre de connexion Google a été fermée avant la fin.";
    case 'auth/popup-blocked':
      return "La fenêtre de connexion Google a été bloquée par votre navigateur. Autorisez les popups.";
    case 'auth/cancelled-popup-request':
      return "Une autre fenêtre de connexion est déjà ouverte.";
    case 'auth/unauthorized-domain':
      return "Ce domaine n'est pas autorisé dans la configuration Firebase.";
    case 'auth/account-exists-with-different-credential':
      return "Un compte existe déjà avec cet email via une autre méthode de connexion.";
    case 'auth/network-request-failed':
      return "Erreur réseau. Vérifiez votre connexion Internet et réessayez.";
    case 'auth/requires-recent-login':
      return "Veuillez vous reconnecter pour effectuer cette action.";
    case 'auth/internal-error':
      return "Une erreur interne est survenue. Réessayez dans un instant.";
    default:
      if (message.toLowerCase().includes('offline') || message.toLowerCase().includes('network')) {
        return "Erreur réseau. Vérifiez votre connexion Internet et réessayez.";
      }
      return message || "Une erreur est survenue lors de l'authentification.";
  }
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isInitializing, setIsInitializing] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      console.log("Auth state changed:", currentUser?.uid);
      setUser(currentUser);
      if (currentUser) {
        // Start initialization but don't block the UI
        initializeUserData(currentUser).catch(err => {
          console.error("Failed to initialize user data:", err);
        });
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const initializeUserData = async (user: User) => {
    if (isInitializing) return;
    setIsInitializing(true);
    
    try {
      console.log("Starting user data initialization for:", user.uid);
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        console.log("Creating user profile...");
        const userData: any = {
          uid: user.uid,
          email: user.email || `user-${user.uid}@example.com`,
          displayName: user.displayName || user.email?.split('@')[0] || 'Élève',
          createdAt: serverTimestamp()
        };
        if (user.photoURL) {
          userData.photoURL = user.photoURL;
        }
        await setDoc(userRef, userData);
      }

      // Check if subjects are already initialized to avoid redundant writes
      const firstSubjectRef = doc(db, 'users', user.uid, 'subjects', CURRICULUM[0].id);
      const firstSubjectSnap = await getDoc(firstSubjectRef);
      
      if (!firstSubjectSnap.exists()) {
        console.log("Initializing curriculum for new user...");
        
        // Use batches to speed up initialization (max 500 operations per batch)
        const { writeBatch } = await import('firebase/firestore');
        let batch = writeBatch(db);
        let operationCount = 0;

        for (const subject of CURRICULUM) {
          const subjectRef = doc(db, 'users', user.uid, 'subjects', subject.id);
          batch.set(subjectRef, {
            name: subject.name,
            coefficient: subject.coefficient,
            grade: 0,
            totalChapters: subject.chapters.length,
            completedChapters: 0,
            color: subject.color,
            icon: subject.icon
          });
          operationCount++;

          for (let i = 0; i < subject.chapters.length; i++) {
            const chapterTitle = subject.chapters[i];
            const chapterRef = doc(db, 'users', user.uid, 'subjects', subject.id, 'chapters', `chap_${i}`);
            batch.set(chapterRef, {
              title: chapterTitle,
              status: 'pending'
            });
            operationCount++;

            // Commit batch if it reaches 400 operations (safe limit)
            if (operationCount >= 400) {
              console.log(`Committing batch (${operationCount} ops)...`);
              await batch.commit();
              batch = writeBatch(db);
              operationCount = 0;
            }
          }
        }

        if (operationCount > 0) {
          console.log(`Committing final batch (${operationCount} ops)...`);
          await batch.commit();
        }
        console.log("Curriculum initialized successfully.");
      } else {
        console.log("Curriculum already initialized.");
      }
    } catch (error) {
      console.error("Error in initializeUserData:", error);
    } finally {
      setIsInitializing(false);
    }
  };

  const clearError = () => setError(null);

  const signInWithGoogle = async () => {
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      if (Capacitor.isNativePlatform()) {
        await signInWithRedirect(auth, provider);
      } else {
        await signInWithPopup(auth, provider);
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
      throw err;
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pass);
    } catch (err) {
      setError(getAuthErrorMessage(err));
      throw err;
    }
  };

  const signUpWithEmail = async (email: string, pass: string) => {
    setError(null);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), pass);
    } catch (err) {
      setError(getAuthErrorMessage(err));
      throw err;
    }
  };

  const sendPasswordReset = async (email: string) => {
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      setError(getAuthErrorMessage(err));
      throw err;
    }
  };

  const logOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Error signing out", err);
    }
  };

  return (
    <AuthContext.Provider value={{
      user, loading, error, clearError,
      signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset, logOut
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
