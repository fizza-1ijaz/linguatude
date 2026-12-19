import { getDownloadURL, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";

export async function itemImageUrl(
  payload: Record<string, unknown>,
): Promise<string | null> {
  const image = payload.image;
  if (typeof image !== "object" || image === null) return null;
  const asset = (image as { asset_id?: unknown }).asset_id;
  if (typeof asset !== "string" || !asset) return null;
  try {
    return await getDownloadURL(ref(storage, asset));
  } catch (err) {
    console.warn("itemImageUrl:", err);
    return null;
  }
}
