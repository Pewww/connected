import { useCallback, useEffect, useState } from "react";
import type { ImageAsset } from "@/entities/image/model";
import { listImages } from "./image-api";

export function useImages() {
  const [images, setImages] = useState<ImageAsset[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listImages();
      setImages(result.images);
    } catch {
      setImages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    void listImages()
      .then((result) => {
        if (active) setImages(result.images);
      })
      .catch(() => {
        if (active) setImages([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { images, loading, refresh };
}
