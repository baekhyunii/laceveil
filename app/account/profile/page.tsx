"use client";

import { useCallback, useRef, useState } from "react";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { getDb, getStorageInstance } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from "@/components/ui";
import { Camera, Loader2, Check } from "lucide-react";

export default function ProfilePage() {
  const { currentUser, userProfile } = useAuth();
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(userProfile?.displayName ?? "");
  const [phone, setPhone] = useState(userProfile?.phone ?? "");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAvatarChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }, []);

  const handleSave = useCallback(async () => {
    if (!currentUser) return;
    setSaving(true);
    setError(null);

    try {
      let photoURL = userProfile?.photoURL ?? "";

      if (avatarFile) {
        const storage = getStorageInstance();
        const storageRef = ref(storage, `avatars/${currentUser.uid}`);
        await uploadBytes(storageRef, avatarFile);
        photoURL = await getDownloadURL(storageRef);
      }

      const db = getDb();
      await updateDoc(doc(db, "users", currentUser.uid), {
        displayName: name,
        phone,
        photoURL,
        updatedAt: serverTimestamp(),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError(t("account.profile.failedSave"));
    } finally {
      setSaving(false);
    }
  }, [currentUser, name, phone, avatarFile, userProfile]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("account.profile.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-dusty-rose-light text-2xl font-bold text-dusty-rose-dark">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  userProfile?.displayName?.[0]?.toUpperCase() ?? "U"
                )}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background shadow-md"
              >
                <Camera size={14} />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
            <div>
              <p className="text-sm font-medium">{t("account.profile.profilePhoto")}</p>
              <p className="text-xs text-muted-foreground">{t("account.profile.jpgPng")}</p>
            </div>
          </div>

          {/* Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("account.profile.fullName")}
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("account.profile.yourName")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("account.profile.phone")}
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0555 00 00 00"
                type="tel"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("account.profile.email")}
            </label>
            <Input value={currentUser?.email ?? ""} disabled />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex items-center gap-3">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : saved ? (
                <Check size={16} />
              ) : null}
              {saving ? t("account.profile.saving") : saved ? t("account.profile.saved") : t("account.profile.updateProfile")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
