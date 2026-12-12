import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { CMSData, AdminCredentials } from "../types/cms";
import { INITIAL_CMS_DATA, DEFAULT_ADMIN_CREDENTIALS } from "../config/defaultData";
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
} from "../lib/firebase";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
} from "firebase/firestore";

export type MediaSlot = "logo" | "hero" | "galleryHero" | "galleryDetail";
export type CloudSyncState = "idle" | "saving" | "saved" | "local-only" | "error";

interface CMSContextType {
  data: CMSData;
  isLoadingCloud: boolean;
  cloudConfigExists: boolean;
  cloudSyncState: CloudSyncState;
  cloudError: string | null;
  updateData: (updater: (prev: CMSData) => CMSData) => void;
  saveNow: (overrideData?: CMSData) => Promise<boolean>;
  resetToDefaults: () => Promise<void>;
  exportJSON: () => string;
  importJSON: (jsonStr: string) => Promise<boolean>;
  processImageFile: (file: File) => Promise<string>;
  uploadSlotImage: (slot: MediaSlot, file: File) => Promise<string>;
  restoreSlotImage: (slot: MediaSlot) => Promise<void>;

  // Auth
  isAdmin: boolean;
  isCloudAdmin: boolean;
  adminEmail: string | null;
  authReady: boolean;
  login: (user: string, pass: string) => boolean;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  credentials: AdminCredentials;
  updateCredentials: (newCreds: AdminCredentials) => void;
}

const STORAGE_KEY_DATA = "inkana_cms_data_v2";
const STORAGE_KEY_AUTH = "inkana_admin_auth_v2";
const STORAGE_KEY_SESSION = "inkana_admin_session_v2";

const MEDIA_SLOTS: MediaSlot[] = ["logo", "hero", "galleryHero", "galleryDetail"];

const CMSContext = createContext<CMSContextType | null>(null);

const clip = (val: unknown, maxLen: number, fallback = ""): string => {
  const s = typeof val === "string" ? val : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
};

const clipMin = (val: unknown, minLen: number, maxLen: number, fallback: string): string => {
  const s = typeof val === "string" ? val.trim() : "";
  if (s.length < minLen) return fallback.slice(0, maxLen);
  return s.length > maxLen ? s.slice(0, maxLen) : s;
};

const mergeCMSData = (parsed: Partial<CMSData>): CMSData => {
  const mergedHero = { ...INITIAL_CMS_DATA.hero, ...(parsed.hero || {}) };
  if (mergedHero.ctaPrimary === "QUIERO PEDIR INKANA") {
    mergedHero.ctaPrimary = INITIAL_CMS_DATA.hero.ctaPrimary;
  }

  const mergedFinalCTA = { ...INITIAL_CMS_DATA.finalCTA, ...(parsed.finalCTA || {}) };
  if (
    mergedFinalCTA.buttonText === "QUIERO PEDIR INKANA AHORA" ||
    mergedFinalCTA.buttonText === "QUIERO PEDIR INKANA"
  ) {
    mergedFinalCTA.buttonText = INITIAL_CMS_DATA.finalCTA.buttonText;
  }

  return {
    ...INITIAL_CMS_DATA,
    ...parsed,
    logoImage: parsed.logoImage || INITIAL_CMS_DATA.logoImage,
    hero: mergedHero,
    presentation: {
      ...INITIAL_CMS_DATA.presentation,
      ...(parsed.presentation || {}),
      specs: parsed.presentation?.specs || INITIAL_CMS_DATA.presentation.specs,
    },
    pricing: {
      ...INITIAL_CMS_DATA.pricing,
      ...(parsed.pricing || {}),
      packages: parsed.pricing?.packages || INITIAL_CMS_DATA.pricing.packages,
    },
    ratings: {
      ...INITIAL_CMS_DATA.ratings,
      ...(parsed.ratings || {}),
      reviews: parsed.ratings?.reviews || INITIAL_CMS_DATA.ratings.reviews,
    },
    contact: {
      ...INITIAL_CMS_DATA.contact,
      ...(parsed.contact || {}),
      whatsappNumber:
        parsed.contact?.whatsappNumber &&
        parsed.contact.whatsappNumber.replace(/\D/g, "").length >= 7
          ? parsed.contact.whatsappNumber
          : INITIAL_CMS_DATA.contact.whatsappNumber,
      paymentMethods: parsed.contact?.paymentMethods || INITIAL_CMS_DATA.contact.paymentMethods,
    },
    faqs: parsed.faqs || INITIAL_CMS_DATA.faqs,
    howToBuy: {
      ...INITIAL_CMS_DATA.howToBuy,
      ...(parsed.howToBuy || {}),
      steps: parsed.howToBuy?.steps || INITIAL_CMS_DATA.howToBuy.steps,
    },
    finalCTA: mergedFinalCTA,
    footer: { ...INITIAL_CMS_DATA.footer, ...(parsed.footer || {}) },
  };
};

const getSlotValue = (data: CMSData, slot: MediaSlot): string => {
  switch (slot) {
    case "logo":
      return data.logoImage;
    case "hero":
      return data.hero.image;
    case "galleryHero":
      return data.presentation.imageHero;
    case "galleryDetail":
      return data.presentation.imageDetail;
  }
};

const setSlotValue = (data: CMSData, slot: MediaSlot, value: string): CMSData => {
  switch (slot) {
    case "logo":
      return { ...data, logoImage: value };
    case "hero":
      return { ...data, hero: { ...data.hero, image: value } };
    case "galleryHero":
      return { ...data, presentation: { ...data.presentation, imageHero: value } };
    case "galleryDetail":
      return { ...data, presentation: { ...data.presentation, imageDetail: value } };
  }
};

const resolveMediaUrls = (
  raw: CMSData,
  mediaMap: Partial<Record<MediaSlot, string>>
): CMSData => {
  let hydrated = { ...raw };
  for (const slot of MEDIA_SLOTS) {
    const val = getSlotValue(hydrated, slot);
    if (val === `media:${slot}` && mediaMap[slot]) {
      hydrated = setSlotValue(hydrated, slot, mediaMap[slot]!);
    } else if (val === `media:${slot}` && !mediaMap[slot]) {
      hydrated = setSlotValue(hydrated, slot, getSlotValue(INITIAL_CMS_DATA, slot));
    }
  }
  return hydrated;
};

const sanitizeForFirestore = (raw: CMSData, uid: string) => {
  const safeImageRef = (val: string, slot: MediaSlot) => {
    if (val.startsWith("data:image/")) {
      return `media:${slot}`;
    }
    return clip(val, 500, getSlotValue(INITIAL_CMS_DATA, slot));
  };

  return {
    brand: clipMin(raw.brand, 1, 100, INITIAL_CMS_DATA.brand),
    logoText: clipMin(raw.logoText, 1, 100, INITIAL_CMS_DATA.logoText),
    logoImage: safeImageRef(raw.logoImage, "logo"),
    line: clipMin(raw.line, 1, 100, INITIAL_CMS_DATA.line),
    name: clipMin(raw.name, 1, 150, INITIAL_CMS_DATA.name),
    denomination: clipMin(raw.denomination, 1, 200, INITIAL_CMS_DATA.denomination),
    size: clipMin(raw.size, 1, 50, INITIAL_CMS_DATA.size),
    servingsPerContainer: Math.max(
      1,
      Math.min(500, Math.round(Number(raw.servingsPerContainer) || INITIAL_CMS_DATA.servingsPerContainer))
    ),
    officialWarning: clipMin(raw.officialWarning, 1, 200, INITIAL_CMS_DATA.officialWarning),
    hero: {
      kicker: clip(raw.hero.kicker, 200),
      titleLine1: clip(raw.hero.titleLine1, 200),
      titleLine2: clip(raw.hero.titleLine2, 250),
      body: clip(raw.hero.body, 1200),
      ctaPrimary: clip(raw.hero.ctaPrimary, 120),
      ctaSecondary: clip(raw.hero.ctaSecondary, 120),
      reassuranceText: clip(raw.hero.reassuranceText, 300),
      image: safeImageRef(raw.hero.image, "hero"),
    },
    presentation: {
      kicker: clip(raw.presentation.kicker, 200),
      titleLine1: clip(raw.presentation.titleLine1, 200),
      titleLine2: clip(raw.presentation.titleLine2, 250),
      body: clip(raw.presentation.body, 1500),
      imageHero: safeImageRef(raw.presentation.imageHero, "galleryHero"),
      imageDetail: safeImageRef(raw.presentation.imageDetail, "galleryDetail"),
      imageHeroTitle: clip(raw.presentation.imageHeroTitle, 200),
      imageDetailTitle: clip(raw.presentation.imageDetailTitle, 200),
      imageHeroDesc: clip(raw.presentation.imageHeroDesc, 500),
      imageDetailDesc: clip(raw.presentation.imageDetailDesc, 500),
      caption: clip(raw.presentation.caption, 400),
      specs: (raw.presentation.specs || []).slice(0, 20).map((s) => ({
        label: clip(s.label, 120),
        value: clip(s.value, 200),
        detail: clip(s.detail, 400),
      })),
      disclaimerTitle: clip(raw.presentation.disclaimerTitle, 200),
      disclaimerText: clip(raw.presentation.disclaimerText, 1500),
    },
    pricing: {
      kicker: clip(raw.pricing.kicker, 200),
      titleLine1: clip(raw.pricing.titleLine1, 200),
      titleLine2: clip(raw.pricing.titleLine2, 250),
      subtitle: clip(raw.pricing.subtitle, 1000),
      packages: (raw.pricing.packages || []).slice(0, 12).map((p) => ({
        id: clip(p.id, 60),
        name: clip(p.name, 120),
        subtitle: clip(p.subtitle, 200),
        units: Math.max(1, Math.round(Number(p.units) || 1)),
        price: p.price === null || p.price === undefined ? null : Math.max(0, Math.round(Number(p.price) || 0)),
        highlighted: Boolean(p.highlighted),
        badge: clip(p.badge, 80),
        description: clip(p.description, 400),
      })),
      wholesaleNote: clip(raw.pricing.wholesaleNote, 600),
    },
    ratings: {
      enabled: Boolean(raw.ratings.enabled),
      averageScore: Math.max(0, Math.min(5, Number(raw.ratings.averageScore) || 0)),
      totalReviews: Math.max(0, Math.min(1000000, Math.round(Number(raw.ratings.totalReviews) || 0))),
      satisfactionRate: Math.max(0, Math.min(100, Math.round(Number(raw.ratings.satisfactionRate) || 0))),
      kicker: clip(raw.ratings.kicker, 200),
      title: clip(raw.ratings.title, 250),
      subtitle: clip(raw.ratings.subtitle, 1000),
      reviews: (raw.ratings.reviews || []).slice(0, 50).map((r) => ({
        id: clip(r.id, 60),
        name: clip(r.name, 120),
        city: clip(r.city, 120),
        rating: Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5))),
        date: clip(r.date, 60),
        comment: clip(r.comment, 800),
        verifiedBuyer: Boolean(r.verifiedBuyer),
      })),
    },
    contact: {
      whatsappNumber: clip((raw.contact.whatsappNumber || "").replace(/\D/g, ""), 30),
      salesCity: clip(raw.contact.salesCity, 200),
      deliveryCoverage: clip(raw.contact.deliveryCoverage, 300),
      estimatedDeliveryTime: clip(raw.contact.estimatedDeliveryTime, 300),
      paymentMethods: (raw.contact.paymentMethods || []).slice(0, 15).map((m) => clip(m, 150)),
    },
    faqs: (raw.faqs || []).slice(0, 30).map((f) => ({
      question: clip(f.question, 300),
      answer: clip(f.answer, 1500),
    })),
    howToBuy: {
      kicker: clip(raw.howToBuy.kicker, 200),
      titleLine1: clip(raw.howToBuy.titleLine1, 200),
      titleLine2: clip(raw.howToBuy.titleLine2, 250),
      subtitle: clip(raw.howToBuy.subtitle, 1000),
      steps: (raw.howToBuy.steps || []).slice(0, 10).map((st) => ({
        number: clip(st.number, 20),
        title: clip(st.title, 150),
        description: clip(st.description, 500),
      })),
      paymentBannerTitle: clip(raw.howToBuy.paymentBannerTitle, 250),
      paymentBannerSubtitle: clip(raw.howToBuy.paymentBannerSubtitle, 200),
      paymentBannerText: clip(raw.howToBuy.paymentBannerText, 800),
      paymentBannerCta: clip(raw.howToBuy.paymentBannerCta, 120),
    },
    finalCTA: {
      badge: clip(raw.finalCTA.badge, 120),
      titleLine1: clip(raw.finalCTA.titleLine1, 200),
      titleLine2: clip(raw.finalCTA.titleLine2, 250),
      subtitle: clip(raw.finalCTA.subtitle, 1000),
      buttonText: clip(raw.finalCTA.buttonText, 120),
    },
    footer: {
      description: clip(raw.footer.description, 800),
      legalNotice: clip(raw.footer.legalNotice, 2000),
      rightsText: clip(raw.footer.rightsText, 300),
    },
    updatedByUid: uid,
  };
};

export const CMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Raw config (with static paths or "media:<slot>" pointers when loaded from cloud)
  const [rawData, setRawData] = useState<CMSData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DATA);
      if (saved) {
        return mergeCMSData(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Error reading CMS data from localStorage", e);
    }
    return INITIAL_CMS_DATA;
  });

  const [mediaMap, setMediaMap] = useState<Partial<Record<MediaSlot, string>>>({});
  const [isLoadingCloud, setIsLoadingCloud] = useState<boolean>(true);
  const [cloudConfigExists, setCloudConfigExists] = useState<boolean>(false);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>("idle");
  const [cloudError, setCloudError] = useState<string | null>(null);

  // Legacy local credentials
  const [credentials, setCredentials] = useState<AdminCredentials>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTH);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Error reading credentials from localStorage", e);
    }
    return DEFAULT_ADMIN_CREDENTIALS;
  });

  const [isLocalAdmin, setIsLocalAdmin] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_SESSION) === "true";
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState<boolean>(false);

  const isAdmin = isCloudAdmin || isLocalAdmin;
  const adminEmail = firebaseUser?.email || null;

  const hasLocalDraftRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rawDataRef = useRef<CMSData>(rawData);
  rawDataRef.current = rawData;

  const checkUserIsAdmin = useCallback(async (user: User | null): Promise<boolean> => {
    if (!user || !user.emailVerified) return false;
    if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }
    try {
      const adminSnap = await getDoc(doc(db, "admins", user.uid));
      return adminSnap.exists();
    } catch {
      return false;
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      const allowed = await checkUserIsAdmin(user);
      setIsCloudAdmin(allowed);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [checkUserIsAdmin]);

  // Real-time Firestore listener for landing config (public read)
  useEffect(() => {
    const configPath = "site_config/landing";
    const configRef = doc(db, "site_config", "landing");

    const unsubscribe = onSnapshot(
      configRef,
      (snapshot) => {
        setIsLoadingCloud(false);
        if (snapshot.exists()) {
          setCloudConfigExists(true);
          const remoteData = snapshot.data() as Partial<CMSData>;
          const merged = mergeCMSData(remoteData);
          setRawData(merged);
          try {
            localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(merged));
          } catch (e) {
            console.warn("Cache write warning:", e);
          }
        } else {
          setCloudConfigExists(false);
        }
      },
      (error) => {
        setIsLoadingCloud(false);
        handleFirestoreError(error, OperationType.GET, configPath);
      }
    );

    return unsubscribe;
  }, []);

  // Real-time Firestore listener for uploaded media assets (public read)
  useEffect(() => {
    const mediaPath = "site_media";
    const mediaQuery = query(
      collection(db, mediaPath),
      where("isPublic", "==", true),
      limit(10)
    );

    const unsubscribe = onSnapshot(
      mediaQuery,
      (snapshot) => {
        const nextMedia: Partial<Record<MediaSlot, string>> = {};
        snapshot.forEach((docSnap) => {
          const docData = docSnap.data() as { slot?: MediaSlot; dataUrl?: string };
          if (docData.slot && MEDIA_SLOTS.includes(docData.slot) && docData.dataUrl) {
            nextMedia[docData.slot] = docData.dataUrl;
          }
        });
        setMediaMap(nextMedia);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, mediaPath);
      }
    );

    return unsubscribe;
  }, []);

  // Write single media slot to Firestore
  const writeMediaSlotToFirestore = useCallback(
    async (slot: MediaSlot, dataUrl: string, uid: string) => {
      const path = `site_media/${slot}`;
      const mediaRef = doc(db, "site_media", slot);
      try {
        const existingSnap = await getDoc(mediaRef);
        const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";

        if (existingSnap.exists()) {
          await updateDoc(mediaRef, {
            dataUrl,
            mimeType,
            isPublic: true,
            updatedByUid: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(mediaRef, {
            slot,
            dataUrl,
            mimeType,
            isPublic: true,
            updatedByUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    []
  );

  // Persist config to Firestore
  const persistConfigToCloud = useCallback(
    async (targetData: CMSData): Promise<boolean> => {
      const user = auth.currentUser;
      if (!user || !isCloudAdmin) {
        setCloudSyncState("local-only");
        return false;
      }

      setCloudSyncState("saving");
      setCloudError(null);

      try {
        // Upload any inline data:image/* blobs to site_media first
        let nextData = { ...targetData };
        for (const slot of MEDIA_SLOTS) {
          const val = getSlotValue(nextData, slot);
          if (val.startsWith("data:image/")) {
            await writeMediaSlotToFirestore(slot, val, user.uid);
            nextData = setSlotValue(nextData, slot, `media:${slot}`);
          }
        }

        const payload = sanitizeForFirestore(nextData, user.uid);
        const configRef = doc(db, "site_config", "landing");
        const existingSnap = await getDoc(configRef);

        if (existingSnap.exists()) {
          await updateDoc(configRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(configRef, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        hasLocalDraftRef.current = false;
        setCloudSyncState("saved");
        return true;
      } catch (error) {
        setCloudSyncState("error");
        setCloudError(error instanceof Error ? error.message : "Error al guardar en la nube");
        handleFirestoreError(error, OperationType.WRITE, "site_config/landing");
      }
    },
    [isCloudAdmin, writeMediaSlotToFirestore]
  );

  const saveNow = useCallback(
    async (overrideData?: CMSData): Promise<boolean> => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      return persistConfigToCloud(overrideData || rawDataRef.current);
    },
    [persistConfigToCloud]
  );

  // Update data (local optimistic + debounced cloud save when Cloud Admin)
  const updateData = useCallback(
    (updater: (prev: CMSData) => CMSData) => {
      setRawData((prev) => {
        const hydratedPrev = resolveMediaUrls(prev, mediaMap);
        const updated = updater(hydratedPrev);

        // Preserve media:<slot> pointers if image wasn't changed to a new dataUrl or static path
        let normalized = { ...updated };
        for (const slot of MEDIA_SLOTS) {
          const prevPointer = getSlotValue(prev, slot);
          const updatedVal = getSlotValue(updated, slot);
          if (prevPointer === `media:${slot}` && updatedVal === mediaMap[slot]) {
            normalized = setSlotValue(normalized, slot, `media:${slot}`);
          }
        }

        try {
          localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(normalized));
        } catch (err) {
          console.error("Storage quota error saving local cache:", err);
        }

        hasLocalDraftRef.current = true;
        rawDataRef.current = normalized;

        if (isCloudAdmin) {
          setCloudSyncState("saving");
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(() => {
            void persistConfigToCloud(normalized);
          }, 900);
        } else {
          setCloudSyncState("local-only");
        }

        return normalized;
      });
    },
    [isCloudAdmin, mediaMap, persistConfigToCloud]
  );

  // Helper to compress and optimize PC uploaded image files strictly under Firestore limits (< 480 KB base64)
  const processImageFile = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        reject(new Error("El archivo seleccionado no es una imagen válida"));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const attempts = [
            { maxDim: 1000, quality: 0.84 },
            { maxDim: 900, quality: 0.76 },
            { maxDim: 760, quality: 0.68 },
            { maxDim: 640, quality: 0.6 },
          ];

          for (const { maxDim, quality } of attempts) {
            let width = img.width;
            let height = img.height;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              reject(new Error("No se pudo procesar la imagen en el navegador"));
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/jpeg", quality);
            if (compressed.length <= 480000 || quality === 0.6) {
              resolve(compressed);
              return;
            }
          }
        };
        img.onerror = () => reject(new Error("No se pudo decodificar la imagen"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Error leyendo el archivo"));
      reader.readAsDataURL(file);
    });
  }, []);

  const uploadSlotImage = useCallback(
    async (slot: MediaSlot, file: File): Promise<string> => {
      const dataUrl = await processImageFile(file);
      const user = auth.currentUser;

      if (isCloudAdmin && user) {
        setCloudSyncState("saving");
        await writeMediaSlotToFirestore(slot, dataUrl, user.uid);
        setMediaMap((prev) => ({ ...prev, [slot]: dataUrl }));

        const nextRaw = setSlotValue(rawDataRef.current, slot, `media:${slot}`);
        setRawData(nextRaw);
        rawDataRef.current = nextRaw;
        await persistConfigToCloud(nextRaw);
      } else {
        updateData((prev) => setSlotValue(prev, slot, dataUrl));
      }

      return dataUrl;
    },
    [isCloudAdmin, persistConfigToCloud, processImageFile, updateData, writeMediaSlotToFirestore]
  );

  const restoreSlotImage = useCallback(
    async (slot: MediaSlot): Promise<void> => {
      const defaultPath = getSlotValue(INITIAL_CMS_DATA, slot);
      const nextRaw = setSlotValue(rawDataRef.current, slot, defaultPath);
      setRawData(nextRaw);
      rawDataRef.current = nextRaw;

      if (isCloudAdmin) {
        setCloudSyncState("saving");
        try {
          const mediaRef = doc(db, "site_media", slot);
          const snap = await getDoc(mediaRef);
          if (snap.exists()) {
            await deleteDoc(mediaRef);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `site_media/${slot}`);
        }
        await persistConfigToCloud(nextRaw);
      } else {
        setCloudSyncState("local-only");
        try {
          localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(nextRaw));
        } catch (e) {
          console.warn(e);
        }
      }
    },
    [isCloudAdmin, persistConfigToCloud]
  );

  const resetToDefaults = useCallback(async () => {
    setRawData(INITIAL_CMS_DATA);
    rawDataRef.current = INITIAL_CMS_DATA;
    try {
      localStorage.removeItem(STORAGE_KEY_DATA);
    } catch (e) {
      console.warn(e);
    }

    if (isCloudAdmin) {
      for (const slot of MEDIA_SLOTS) {
        try {
          const mediaRef = doc(db, "site_media", slot);
          const snap = await getDoc(mediaRef);
          if (snap.exists()) {
            await deleteDoc(mediaRef);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `site_media/${slot}`);
        }
      }
      await persistConfigToCloud(INITIAL_CMS_DATA);
    }
  }, [isCloudAdmin, persistConfigToCloud]);

  const data = resolveMediaUrls(rawData, mediaMap);

  const exportJSON = () => {
    return JSON.stringify(data, null, 2);
  };

  const importJSON = async (jsonStr: string): Promise<boolean> => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed && typeof parsed === "object") {
        const merged = mergeCMSData(parsed);
        setRawData(merged);
        rawDataRef.current = merged;
        if (isCloudAdmin) {
          await persistConfigToCloud(merged);
        } else {
          try {
            localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(merged));
          } catch (e) {
            console.warn(e);
          }
          setCloudSyncState("local-only");
        }
        return true;
      }
    } catch (e) {
      console.error("Invalid JSON:", e);
    }
    return false;
  };

  // Auth functions
  const login = (user: string, pass: string): boolean => {
    if (
      user.trim().toLowerCase() === credentials.username.toLowerCase() &&
      pass === credentials.passwordHash
    ) {
      setIsLocalAdmin(true);
      try {
        localStorage.setItem(STORAGE_KEY_SESSION, "true");
      } catch (e) {
        console.warn(e);
      }
      return true;
    }
    return false;
  };

  const loginWithGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const allowed = await checkUserIsAdmin(user);

      if (!allowed) {
        await signOut(auth);
        return {
          ok: false,
          error: `La cuenta ${user.email || ""} no está autorizada como administrador. Inicia sesión con la cuenta principal (${BOOTSTRAPPED_ADMIN_EMAIL}).`,
        };
      }

      setFirebaseUser(user);
      setIsCloudAdmin(true);
      setIsLocalAdmin(true);
      try {
        localStorage.setItem(STORAGE_KEY_SESSION, "true");
      } catch (e) {
        console.warn(e);
      }

      // If Firestore doesn't have landing doc yet or user made local edits before signing in, sync now!
      const configSnap = await getDoc(doc(db, "site_config", "landing"));
      if (!configSnap.exists() || hasLocalDraftRef.current) {
        // Defer slightly or call write directly using user.uid
        let nextData = { ...rawDataRef.current };
        for (const slot of MEDIA_SLOTS) {
          const val = getSlotValue(nextData, slot);
          if (val.startsWith("data:image/")) {
            await writeMediaSlotToFirestore(slot, val, user.uid);
            nextData = setSlotValue(nextData, slot, `media:${slot}`);
          }
        }
        setRawData(nextData);
        rawDataRef.current = nextData;
        const payload = sanitizeForFirestore(nextData, user.uid);
        if (configSnap.exists()) {
          await updateDoc(doc(db, "site_config", "landing"), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, "site_config", "landing"), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        hasLocalDraftRef.current = false;
        setCloudSyncState("saved");
      }

      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al iniciar sesión con Google";
      if (msg.includes("popup-closed-by-user")) {
        return { ok: false, error: "Se cerró la ventana de inicio de sesión antes de completar." };
      }
      return { ok: false, error: msg };
    }
  };

  const logout = async () => {
    setIsLocalAdmin(false);
    setIsCloudAdmin(false);
    try {
      localStorage.removeItem(STORAGE_KEY_SESSION);
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const updateCredentials = (newCreds: AdminCredentials) => {
    setCredentials(newCreds);
    try {
      localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(newCreds));
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <CMSContext.Provider
      value={{
        data,
        isLoadingCloud,
        cloudConfigExists,
        cloudSyncState,
        cloudError,
        updateData,
        saveNow,
        resetToDefaults,
        exportJSON,
        importJSON,
        processImageFile,
        uploadSlotImage,
        restoreSlotImage,
        isAdmin,
        isCloudAdmin,
        adminEmail,
        authReady,
        login,
        loginWithGoogle,
        logout,
        credentials,
        updateCredentials,
      }}
    >
      {children}
    </CMSContext.Provider>
  );
};

export const useCMS = () => {
  const context = useContext(CMSContext);
  if (!context) {
    throw new Error("useCMS must be used within a CMSProvider");
  }
  return context;
};
