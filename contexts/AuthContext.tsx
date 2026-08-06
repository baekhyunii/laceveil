"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { getAuthInstance, getDb } from "@/lib/firebase/client";
import type { User as UserProfile } from "@/types";

interface AuthContextValue {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string, phone: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const createUserProfile = useCallback(
    async (user: User, name: string, phone: string) => {
      const db = getDb();
      const profile: Omit<UserProfile, "id"> = {
        email: user.email || "",
        displayName: name,
        photoURL: user.photoURL || "",
        phone,
        admin: false,
        wishlist: [],
        recentlyViewed: [],
        addresses: [],
        createdAt: serverTimestamp() as UserProfile["createdAt"],
        updatedAt: serverTimestamp() as UserProfile["updatedAt"],
      };
      await setDoc(doc(db, "users", user.uid), profile);
      setUserProfile({ id: user.uid, ...profile } as UserProfile);
    },
    []
  );

  useEffect(() => {
    const auth = getAuthInstance();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log("[AuthContext] onAuthStateChanged, user:", user?.uid ?? "null");
      setCurrentUser(user);
      if (user) {
        try {
          const db = getDb();
          const snap = await getDoc(doc(db, "users", user.uid));
          console.log("[AuthContext] profile exists:", snap.exists(), "data:", snap.data());
          if (snap.exists()) {
            setUserProfile({ id: snap.id, ...snap.data() } as UserProfile);
          } else {
            setUserProfile(null);
          }
        } catch (err) {
          console.error("[AuthContext] Failed to fetch profile:", err);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name: string, phone: string) => {
      const auth = getAuthInstance();
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await createUserProfile(cred.user, name, phone);
    },
    [createUserProfile]
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = getAuthInstance();
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const auth = getAuthInstance();
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);

    const db = getDb();
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (!snap.exists()) {
      await createUserProfile(
        cred.user,
        cred.user.displayName || "",
        cred.user.phoneNumber || ""
      );
    } else {
      setUserProfile({ id: snap.id, ...snap.data() } as UserProfile);
    }
  }, [createUserProfile]);

  const signOut = useCallback(async () => {
    const auth = getAuthInstance();
    await firebaseSignOut(auth);
    setUserProfile(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const auth = getAuthInstance();
    await sendPasswordResetEmail(auth, email);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        loading,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
