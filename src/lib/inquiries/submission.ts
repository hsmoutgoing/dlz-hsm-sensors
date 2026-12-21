export type InquiryAttempt = { id: string; payload: string };

/** Keep retry identity independent of elapsed time and single-use verification tokens. */
export function inquiryAttempt(previous: InquiryAttempt | null, fields: object): InquiryAttempt {
  const payload = JSON.stringify(fields);
  return previous?.payload === payload ? previous : { id: crypto.randomUUID(), payload };
}

export function confirmedReceipt(response: Response, body: unknown, requestId: string) {
  if (!response.ok || !body || typeof body !== 'object') return null;
  const receipt = body as { ok?: unknown; reference?: unknown; temporary?: unknown };
  return receipt.ok === true && receipt.reference === requestId
    ? { reference: requestId, temporary: receipt.temporary === true }
    : null;
}
