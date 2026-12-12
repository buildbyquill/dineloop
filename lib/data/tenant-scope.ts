export interface TenantSnapshot {
  restaurant: { id: string };
}

export function snapshotBelongsToTenant(
  snapshot: TenantSnapshot | null | undefined,
  restaurantId: string,
): boolean {
  return snapshot?.restaurant?.id === restaurantId;
}
