// mobile_app/lib/businessContext.ts
//
// Business details for AI review replies, read from the GMB profile whose
// reviews are being answered. Account-level business name, city and state are
// not used: one account can have several GMB profiles.

export interface BusinessContext {
  businessName?: string;
  businessCategory?: string;
  businessLocation?: string;
}

export async function fetchBusinessContext(
  locationId: string,
): Promise<BusinessContext> {
  const token = localStorage.getItem("accessToken");
  const res = await fetch(
    `/api/google/locations/get?locationId=${locationId}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const json = await res.json();
  if (!json.success) throw new Error(json.error ?? "Failed to load profile");

  const { title, categories, storefrontAddress } = json.data;
  return {
    businessName: title,
    businessCategory: categories?.primaryCategory?.displayName,
    // Service-area businesses have no storefront address: leave it out
    businessLocation:
      [storefrontAddress?.locality, storefrontAddress?.administrativeArea]
        .filter(Boolean)
        .join(", ") || undefined,
  };
}
