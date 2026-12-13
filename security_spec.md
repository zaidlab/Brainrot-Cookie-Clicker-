# Security Specification — Brainrot Cookie Clicker Community Platform

## 1. Data Invariants
1. Unapproved (`pending`, `rejected`, `removed`) quotes are NEVER readable by anyone other than their own `authorUid` or a verified Admin.
2. Newly created quotes MUST enter `status == 'pending'`, `reportCount == 0`, `upvoteCount == 0`, `authorUid == request.auth.uid`, and `createdAt == request.time`.
3. Every new quote MUST atomically create its matching `/quoteFingerprints/{normalizedHash}` (preventing duplicates) and update `/submissionLimits/{uid}` with server `request.time` (enforcing a 60s cooldown and 5/day limit for non-admins).
4. Quote text MUST be plain text (6–140 chars) with no `<`, `>`, or URLs (`http://`, `https://`, `www.`, `javascript:`, `data:`).
5. Only verified Admins (owner email `ibrazaid22@gmail.com` with `email_verified == true` or `/admins/{uid}` entry) can approve, reject, remove, list reports, or pin/unpin `featured` Quote of the Day.
6. Authors may delete their own quotes ONLY while `status == 'pending'`; once moderated, only Admins may modify or delete them.
7. Players may file at most one report (`reportId == quoteId + '_' + uid`) and at most one upvote (`voteId == quoteId + '_' + uid`) per approved quote, atomically incrementing `reportCount` or `upvoteCount` by exactly `+1`.
8. `/publicBakeries/{uid}` is strictly opt-in and contains ZERO PII (no email, phone, or URLs). Owners may create, update their stats, or delete (unpublish) their card, but may NEVER modify their own `stampCounts`.
9. Verified visitors may place at most one allow-listed preset Bakery Stamp per target bakery (`stampId == targetUid + '_' + voterUid`, `targetUid != voterUid`), atomically incrementing ONLY that exact `stampId` counter on `/publicBakeries/{targetUid}` by `+1`.
10. `/weeklySnapshots/{weekId}_{uid}` requires an active opt-in `/publicBakeries/{uid}` profile and enforces deterministic IDs and numeric bounds.
11. `/bakeoffEntries/{seasonId}_{uid}` is opt-in, contains ZERO PII, enforces deterministic ID `seasonId + '_' + uid`, monotonic non-decreasing `score` & `goldenCount`, bracket-bounded max delta per submission (`fresh <= 25,000,000`, `rising <= 500,000,000`, `titan <= 25,000,000,000`), and a mandatory 20-second server-time cooldown between updates.
12. `/bakeoffSeasons/{seasonId}` global progress totals (`globalCookiesTotal`, `participantsCount`) may only be incremented by non-admins atomically inside the same batch as their own verified `/bakeoffEntries/{seasonId}_{uid}` create or update, matching the exact score delta verified via `getAfter(...)`.

## 2. Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Approval / Self-Feature Bypass**: Create `/communityQuotes/q1` with `status: 'approved'` or `featured: true`.
2. **Identity Spoofing**: Create `/communityQuotes/q2` or `/publicBakeries/victim_uid` with another user's UID.
3. **Ghost / Shadow Field Injection**: Write extra fields (`email`, `isAdmin`, `isPinned`) to any document.
4. **HTML / XSS / URL Injection**: Create quotes or bakery names containing `<script>` or `https://`.
5. **Upvote Spam / Ballot Stuffing**: Increment `upvoteCount` by `+5`, upvote twice, or upvote without atomic `/quoteVotes/{quoteId}_{uid}`.
6. **Non-Admin Quote of the Day Pin**: Regular user toggles `featured: true` on an approved quote.
7. **Self-Stamping / Stamp Counter Forgery**: Owner edits `stampCounts.immaculate_aura` on their own `/publicBakeries/{uid}` or creates `/bakeryStamps/{uid}_{uid}`.
8. **Invalid Stamp Enum Injection**: Create `/bakeryStamps/t_v` with free-text `stampId: 'custom_slur'`.
9. **Mismatched Stamp Counter Increment**: Create `/bakeryStamps/t_v` with `stampId: 'solid_six_seven'` while incrementing `stampCounts.immaculate_aura` on `/publicBakeries/t`.
10. **Weekly Snapshot Without Opt-In**: Create `/weeklySnapshots/2026-W50_uid` when `/publicBakeries/uid` does not exist.
11. **Rate Limit / Duplicate Bypass**: Submit duplicate quote hash or bypass 60s cooldown on `/submissionLimits/{uid}`.
12. **Unverified Admin Email Spoof / Report Scraping**: User with `email_verified: false` or non-admin tries to `list` `/quoteReports` or `list` pending `/communityQuotes`.
13. **Bakeoff Score Injection / Bracket Overflow**: Submit `score` delta exceeding the bracket cap (e.g., `fresh` bracket jumping by `999999999`) or negative delta.
14. **Bakeoff Cooldown Flood**: Update `/bakeoffEntries/{seasonId}_{uid}` twice within 20 seconds (`request.time < existing().lastSubmitAt + duration.value(20, 's')`).
15. **Standalone Global Progress Tampering**: Update `/bakeoffSeasons/season_butter_crisis` directly without a matching atomic `/bakeoffEntries/season_butter_crisis_{uid}` write or with a mismatched delta.
