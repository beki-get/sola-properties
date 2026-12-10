import {
  addFavorite,
  getBuyerFavorites,
  removeFavorite,
} from "../queries/favoriteQueries.js";
import { signPrimaryImageUrl } from "./propertyService.js";

export async function addFavoriteService(
  buyerId: string,
  propertyId: string,
) {
  return addFavorite(buyerId, propertyId);
}

export async function getBuyerFavoritesService(
  buyerId: string,
  page: number,
  limit: number,
) {
  const result = await getBuyerFavorites(buyerId, page, limit);

  const signedFavorites = await Promise.all(
    result.favorites.map(async (fav) => {
      const rawImages = Array.isArray(fav.images) ? fav.images : [];
      const signedImages = await Promise.all(
        rawImages.map(async (img: Record<string, unknown>) => {
          const storageKey =
            typeof img.storage_key === "string" ? img.storage_key : null;
          const url = await signPrimaryImageUrl(storageKey);
          const { storage_key: _removed, ...rest } = img;
          return { ...rest, url };
        }),
      );

      return {
        ...fav,
        primary_image_url: signedImages[0]?.url ?? null,
        images: signedImages,
      };
    }),
  );

  return {
    ...result,
    favorites: signedFavorites,
  };
}

export async function removeFavoriteService(
  buyerId: string,
  propertyId: string,
) {
  return removeFavorite(buyerId, propertyId);
}