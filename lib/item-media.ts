import { getDownloadURL, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";

export async function itemImageUrl(
  payload: Record<string, unknown>,
): Promise<string | null> {
  const result = await loadItemImage(payload);
  return result.url;
}

export async function loadItemImage(
  payload: Record<string, unknown>,
): Promise<{ url: string | null; failed: boolean }> {
  const image = payload.image;
  if (typeof image !== "object" || image === null) {
    return { url: null, failed: false };
  }
  const asset = (image as { asset_id?: unknown }).asset_id;
  if (typeof asset !== "string" || !asset) return { url: null, failed: false };
  try {
    return { url: await getDownloadURL(ref(storage, asset)), failed: false };
  } catch (err) {
    console.warn("itemImageUrl:", err);
    return { url: null, failed: true };
  }
}
