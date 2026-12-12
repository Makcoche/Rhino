// Phase 0 Security Rules Verification Specification (Emulator / Rules Unit Test)
// Covers all 12 "Dirty Dozen" adversarial payloads and legitimate operations.

export const DIRTY_DOZEN_TESTS = [
  { id: 1, name: "Unauthenticated Config Write", path: "site_config/landing", op: "write", expected: "PERMISSION_DENIED" },
  { id: 2, name: "Non-Admin Signed-In Write", path: "site_config/landing", op: "update", expected: "PERMISSION_DENIED" },
  { id: 3, name: "Unverified Admin Email Spoof", path: "site_config/landing", op: "write", expected: "PERMISSION_DENIED" },
  { id: 4, name: "Shadow Field Injection", path: "site_config/landing", op: "create", expected: "PERMISSION_DENIED" },
  { id: 5, name: "Arbitrary Config ID Poisoning", path: "site_config/evil", op: "create", expected: "PERMISSION_DENIED" },
  { id: 6, name: "Oversized Media Payload", path: "site_media/hero", op: "create", expected: "PERMISSION_DENIED" },
  { id: 7, name: "Malicious Non-Image Data URI", path: "site_media/hero", op: "create", expected: "PERMISSION_DENIED" },
  { id: 8, name: "Invalid Media Slot ID", path: "site_media/evil", op: "create", expected: "PERMISSION_DENIED" },
  { id: 9, name: "Client Timestamp Forgery", path: "site_config/landing", op: "update", expected: "PERMISSION_DENIED" },
  { id: 10, name: "Immutable createdAt Tampering", path: "site_config/landing", op: "update", expected: "PERMISSION_DENIED" },
  { id: 11, name: "Self-Promotion in /admins", path: "admins/attacker_uid", op: "create", expected: "PERMISSION_DENIED" },
  { id: 12, name: "Blanket Collection List on site_config", path: "site_config", op: "list", expected: "PERMISSION_DENIED" },
] as const;
