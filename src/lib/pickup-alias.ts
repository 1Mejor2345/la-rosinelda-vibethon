export const pickupAliasLimit = 24;

// A short demo nickname, not a contact field. No full names, phone numbers or links.
export function pickupAlias(value: string): string | null {
  const alias = value.normalize("NFC").trim();
  if (alias.length < 2 || alias.length > pickupAliasLimit) return null;
  return /^\p{L}+(?:[-'’]\p{L}+)?[0-9]{0,2}$/u.test(alias) ? alias : null;
}
