import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export type NotificationPrefs = {
  daily: boolean;
  streak: boolean;
  mock: boolean;
  product: boolean;
  quiet: boolean;
  preferredTime: string;
  quietFrom: string;
  quietUntil: string;
};

export const defaultNotificationPrefs: NotificationPrefs = {
  daily: true,
  streak: true,
  mock: true,
  product: false,
  quiet: false,
  preferredTime: "19:00",
  quietFrom: "22:00",
  quietUntil: "07:00",
};

export async function getNotificationPrefs(
  uid = auth.currentUser?.uid,
): Promise<NotificationPrefs> {
  if (!uid) return defaultNotificationPrefs;
  const snap = await getDoc(doc(db, "users", uid));
  const raw = snap.data()?.notificationPrefs;
  if (typeof raw !== "object" || raw === null) return defaultNotificationPrefs;
  return { ...defaultNotificationPrefs, ...(raw as Partial<NotificationPrefs>) };
}

export async function saveNotificationPrefs(
  prefs: Partial<NotificationPrefs>,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("You must be signed in.");
  const current = await getNotificationPrefs(uid);
  await updateDoc(doc(db, "users", uid), {
    notificationPrefs: { ...current, ...prefs },
  });
}

export type InboxNotification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: Date | null;
};

export async function listNotifications(
  uid = auth.currentUser?.uid,
): Promise<InboxNotification[]> {
  if (!uid) return [];
  const snap = await getDocs(
    query(
      collection(db, "users", uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(50),
    ),
  );
  return snap.docs.map((d) => {
    const data = d.data();
    const created = data.createdAt;
    return {
      id: d.id,
      title: String(data.title ?? "Notification"),
      body: String(data.body ?? ""),
      read: Boolean(data.read),
      createdAt:
        created && typeof created.toDate === "function"
          ? created.toDate()
          : null,
    };
  });
}

export async function markNotificationRead(id: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  await updateDoc(doc(db, "users", uid, "notifications", id), { read: true });
}

export function watchNotifications(
  onNext: (items: InboxNotification[]) => void,
  uid = auth.currentUser?.uid,
): Unsubscribe | null {
  if (!uid) {
    onNext([]);
    return null;
  }
  return onSnapshot(
    query(
      collection(db, "users", uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(50),
    ),
    (snap) => {
      onNext(
        snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt;
          return {
            id: d.id,
            title: String(data.title ?? "Notification"),
            body: String(data.body ?? ""),
            read: Boolean(data.read),
            createdAt:
              created && typeof created.toDate === "function"
                ? created.toDate()
                : null,
          };
        }),
      );
    },
    () => onNext([]),
  );
}
