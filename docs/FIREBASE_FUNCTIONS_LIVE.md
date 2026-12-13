# Live Cloud Functions audit (project `linguatude`)

Region for callables: **`us-central1`**. Web and mobile share the same backends.

## Auth

| Function | Web |
|----------|-----|
| `sendVerificationEmail` | `lib/functions-auth.ts` |
| `verifyEmailCode` | `lib/functions-auth.ts` |
| `sendPasswordReset` | `lib/functions-auth.ts` |
| `deleteAccount` | `lib/functions-learning.ts` → Account → Privacy |
| `requestDataExport` | `lib/functions-learning.ts` → Account → Privacy |
| `onUserCreate` | server only |

## Devices

| Function | Web |
|----------|-----|
| `registerDevice` | `lib/devices.ts` (on sign-in via `auth-provider`) |
| `removeDevice` | Account → Devices |

## Diagnostic

| Function | Web |
|----------|-----|
| `startDiagnostic` / `finalizeDiagnostic` / `skipDiagnostic` / `getDiagnosticAudio` | `lib/functions-diagnostic.ts` |
| `prepareDiagnostic` | server only |

## Learning / practice

| Function | Web |
|----------|-----|
| `ensureEntitlement` | `lib/entitlements.ts` |
| `getNextItems` | `lib/items.ts` |
| `getQuestionAudio` / `issueItemAudio` | `lib/items.ts` |
| `scoreTextAttempt` / `scoreWritingAttempt` | `lib/attempts.ts` |
| `issueAudioPlayToken` | `lib/attempts.ts` |
| `onAudioUploaded` | Storage trigger — speaking upload path `audio/{uid}/{attemptId}.*` |
| `rebuildPlan` | `lib/plan.ts` → Progress → Plan Editor |
| `createMockSession` / `advanceMockState` / `finalizeMock` | `lib/mock.ts` → Mock hub / Full mock |
| `askAyra` | `lib/ayra.ts` → Help Center chat |
| `verifyPurchase` | **native IAP only** (not used on web) |

## Firestore (client mirrors mobile)

| Path / field | Web |
|--------------|-----|
| `users/{uid}.notificationPrefs` | `lib/notifications.ts` → Account → Notifications |
| `users/{uid}/aggregates/{examId}` | `lib/aggregates.ts` → Progress dashboard (“Not enough data” rule) |
| `users/{uid}/vocab/{cardId}` | `lib/vocab.ts` → Vocabulary drill (SM-2) |
| `users/{uid}/plans/{examId}` settings | `lib/plan.ts` (then `rebuildPlan`) |
| `sessions` mock history | `lib/mock.ts` |
| `users/{uid}/notifications` | inbox bell |

## Notes

- Do not redeploy Cloud Functions from a stale local mobile tree.
- App Check may warn; enforcement is off so Auth-valid requests still succeed.
- Billing (`verifyPurchase`) stays iOS/Android-only; web uses its own purchase/premium UI.
