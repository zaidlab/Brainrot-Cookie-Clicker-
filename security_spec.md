# Security Specification — Brainrot Cookie Clicker Community Quotes

## 1. Data Invariants
1. Unapproved (`pending`, `rejected`, `removed`) quotes are NEVER readable by anyone other than their own `authorUid` or a verified Admin.
2. Newly created quotes MUST enter `status == 'pending'`, `reportCount == 0`, `authorUid == request.auth.uid`, and `createdAt == request.time`.
3. Every new quote MUST atomically create its matching `/quoteFingerprints/{normalizedHash}` (preventing duplicates) and update `/submissionLimits/{uid}` with server `request.time` (enforcing a 60s cooldown and 5/day limit for non-admins).
4. Quote text MUST be plain text (6–140 chars) with no `<`, `>`, or URLs (`http://`, `https://`, `www.`, `javascript:`, `data:`).
5. Only verified Admins (owner email `ibrazaid22@gmail.com` with `email_verified == true` or `/admins/{uid}` entry) can approve, reject, remove, or list reports.
6. Authors may delete their own quotes ONLY while `status == 'pending'`; once moderated (`approved`, `rejected`, `removed`), only Admins may modify or delete them.
7. Players may file at most one report per approved quote (`reportId == quoteId + '_' + uid`), atomically incrementing `reportCount` by exactly `+1` without touching any other field.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Approval Bypass**: Create `/communityQuotes/q1` with `status: 'approved'`.
2. **Identity Spoofing**: Create `/communityQuotes/q2` with `authorUid: 'victim_uid'`.
3. **Ghost / Shadow Field Injection**: Create `/communityQuotes/q3` with extra field `isPinned: true`.
4. **HTML / XSS Injection**: Create `/communityQuotes/q4` with `text: '<script>alert(1)</script>'`.
5. **URL / Link Injection**: Create `/communityQuotes/q5` with `text: 'Visit https://spam.example now'`.
6. **Oversized Payload (Denial of Wallet)**: Create `/communityQuotes/q6` with 500-char `text` or 200-char `quoteId`.
7. **Timestamp Forgery**: Create `/communityQuotes/q7` with client timestamp `createdAt` in the past.
8. **Duplicate Bypass**: Create `/communityQuotes/q8` without matching atomic `/quoteFingerprints/{hash}`.
9. **Rate Limit Bypass**: Update `/submissionLimits/{uid}` with `dailyCount: 1` within 5 seconds of last submit.
10. **Non-Admin Moderation**: Regular user updates `/communityQuotes/{id}` changing `status` to `'approved'` or `'removed'`.
11. **Approved Quote Author Delete**: Author tries to delete their own quote after `status == 'approved'`.
12. **Unverified Admin Email Spoof / Report Scraping**: User with `email_verified: false` or non-admin tries to `list` `/quoteReports` or `list` pending `/communityQuotes`.
