// A fragment stays in the customer's browser. The API receives the key only
// in the Authorization header, never as a sale ID or a pickup code.
export function isTrackingToken(value: unknown): value is string {
  return typeof value === "string" && /^[\w-]{43}$/.test(value);
}

export function trackingPath(token: string, english = false) {
  return (english ? "/en/pedido#" : "/pedido#") + token;
}
