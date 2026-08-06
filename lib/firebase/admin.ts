import { initializeApp, getApps, cert, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage, type Storage } from "firebase-admin/storage";
import * as path from "path";
import * as fs from "fs";

let adminApp: App;
let adminDb: Firestore;
let adminStorage: Storage;

function getServiceAccount() {
  const serviceAccountPath = path.join(
    process.cwd(),
    "serviceAccountKey.json"
  );

  if (fs.existsSync(serviceAccountPath)) {
    return JSON.parse(fs.readFileSync(serviceAccountPath, "utf-8"));
  }

  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return {
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }

  throw new Error(
    "Missing Firebase Admin credentials. Add serviceAccountKey.json to project root or set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY env vars."
  );
}

function getAdminApp(): App {
  if (!getApps().length) {
    adminApp = initializeApp({
      credential: cert(getServiceAccount()),
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
  } else {
    adminApp = getApps()[0]!;
  }
  return adminApp;
}

function getAdminDb(): Firestore {
  if (!adminDb) {
    adminDb = getFirestore(getAdminApp());
  }
  return adminDb;
}

function getAdminStorage(): Storage {
  if (!adminStorage) {
    adminStorage = getStorage(getAdminApp());
  }
  return adminStorage;
}

export { getAdminApp, getAdminDb, getAdminStorage };
