interface ReadError {
  code?: string;
}

/**
 * Tell "no such row" apart from "the read failed" for a `.single()` query.
 * Returns true only when PostgREST answered "0 rows". Public pages are cached,
 * so a failed read must throw: returning null would cache a 404 until the next
 * revalidation, while a throw keeps the last good copy.
 */
export function isMissingRow(
  label: string,
  data: unknown,
  error: ReadError | null,
): boolean {
  if (error?.code === "PGRST116") return true;
  // postgrest-js reports an empty upstream 404 as data=null, error=null.
  if (error || !data) throwReadError(label, error);
  return false;
}

/** Log the code only and throw without upstream details. */
export function throwReadError(label: string, error: ReadError | null): never {
  console.error(`${label}: read failed`, {
    code: error?.code ?? "INVALID_RESPONSE",
  });
  throw new Error(`${label}: read failed`);
}
