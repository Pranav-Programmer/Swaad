// ─── Generate 6-digit OTP ─────────────────────────────────────────────────────

export function generateOTP(): string {
  // Cryptographically random 6-digit number (100000–999999)
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  const num = (array[0] % 900000) + 100000;
  return num.toString();
}

// ─── Format OTP for display ────────────────────────────────────────────────────

export function formatOTP(otp: string): string {
  // Display as "123 456" for readability
  return `${otp.slice(0, 3)} ${otp.slice(3)}`;
}
