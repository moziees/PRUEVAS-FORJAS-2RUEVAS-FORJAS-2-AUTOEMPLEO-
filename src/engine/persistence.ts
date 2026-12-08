import type { MediaAsset, PubliForgeProject } from "../types/studio";
import { normalizeProject } from "../data/presets";

const DB_NAME = "publiforge_workspace_v1";
const DB_VERSION = 1;
const STORE_PROJECT = "project";
const STORE_MEDIA = "media";

interface StoredMediaRow {
  id: string;
  name: string;
  kind: "image" | "audio" | "video" | "model3d";
  mimeType: string;
  blob: Blob;
}

function openWorkspaceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no disponible"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECT)) {
        db.createObjectStore(STORE_PROJECT);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Error abriendo IndexedDB"));
  });
}

export async function saveWorkspaceState(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>
): Promise<void> {
  const db = await openWorkspaceDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_PROJECT, STORE_MEDIA], "readwrite");
      tx.objectStore(STORE_PROJECT).put(project, "active");

      const mediaStore = tx.objectStore(STORE_MEDIA);
      mediaStore.clear();
      for (const asset of mediaMap.values()) {
        const row: StoredMediaRow = {
          id: asset.id,
          name: asset.name,
          kind: asset.kind,
          mimeType: asset.mimeType,
          blob: asset.file,
        };
        mediaStore.put(row);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Error guardando estado"));
    });
  } finally {
    db.close();
  }
}

export async function loadWorkspaceState(): Promise<{
  project: PubliForgeProject;
  assets: MediaAsset[];
} | null> {
  const db = await openWorkspaceDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_PROJECT, STORE_MEDIA], "readonly");
      const projReq = tx.objectStore(STORE_PROJECT).get("active");
      const mediaReq = tx.objectStore(STORE_MEDIA).getAll();

      tx.oncomplete = async () => {
        const rawProject = projReq.result as PubliForgeProject | undefined;
        if (!rawProject || rawProject.app !== "publiforge") {
          resolve(null);
          return;
        }
        const rows = (mediaReq.result as StoredMediaRow[]) ?? [];
        const assets: MediaAsset[] = [];
        for (const row of rows) {
          try {
            const file = new File([row.blob], row.name, { type: row.mimeType });
            const url = URL.createObjectURL(file);
            const bitmap =
              row.kind === "image" ? await createImageBitmap(file) : undefined;
            assets.push({
              id: row.id,
              name: row.name,
              kind: row.kind,
              mimeType: row.mimeType,
              file,
              url,
              bitmap,
            });
          } catch {
            // Skip corrupted media entry gracefully
          }
        }
        resolve({
          project: normalizeProject(rawProject),
          assets,
        });
      };

      tx.onerror = () => reject(tx.error ?? new Error("Error leyendo estado"));
    });
  } finally {
    db.close();
  }
}

export async function clearWorkspaceState(): Promise<void> {
  const db = await openWorkspaceDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_PROJECT, STORE_MEDIA], "readwrite");
      tx.objectStore(STORE_PROJECT).clear();
      tx.objectStore(STORE_MEDIA).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
