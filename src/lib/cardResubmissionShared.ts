/**
 * Client-safe pieces of the card-resubmission model (no DB/email imports).
 * Used by both server routes and admin/applicant UI components.
 */

export type ChangedCardField = {
  field: string;
  old: string | null;
  new: string | null;
};

/**
 * Fields the applicant can change on a card application. Card status, internal
 * ids and acknowledgement/resubmission metadata are intentionally excluded so
 * they can never appear in changed_fields diffs.
 */
export const DIFFABLE_CARD_FIELDS = [
  "cnicno",
  "cardaddress",
  "delivery_city",
  "delivery_society_name",
  "delivery_street_no",
  "delivery_house_no",
  "comment",
  "card_image",
] as const;

const FIELD_LABELS: Record<string, string> = {
  cnicno: "CNIC",
  cardaddress: "Delivery address",
  delivery_city: "Delivery city",
  delivery_society_name: "Delivery society",
  delivery_street_no: "Delivery street no",
  delivery_house_no: "Delivery house no",
  comment: "Comment",
  card_image: "Profile photo",
};

export function cardFieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

/** True when the application is freshly resubmitted and not yet acknowledged. */
export function isFreshlyResubmitted(
  resubmittedAt: string | null | undefined,
  adminAcknowledgedAt: string | null | undefined,
): boolean {
  if (!resubmittedAt) return false;
  if (!adminAcknowledgedAt) return true;
  return new Date(resubmittedAt).getTime() > new Date(adminAcknowledgedAt).getTime();
}
