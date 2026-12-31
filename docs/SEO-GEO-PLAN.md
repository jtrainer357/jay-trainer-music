# Finish the SEO and GEO work: step-by-step plan

Written 2026-12-31. It follows from [SEO-GEO-EVALUATION.md](SEO-GEO-EVALUATION.md), Codex's audit and changes from 2026-12-30.

**Goal:** people who search for the sound (not the name) find Jay, and AI answers describe him correctly and link here.
**Starting point:** 3 of 4 name searches found the site. 0 of 4 discovery searches mentioned Jay.
**Rule for every step:** do it only if it changes the result. Each step has an owner, a time estimate and a done check. Steps marked **Jay** need his logins or his decision.

Ledger items that apply throughout: #3 truth (facts match SONG_FACTS, unknowns are [TK]), #4 no em dashes, #5 Pittsburgh first, #6 human-made, #7 no live-show claims, #11 nothing points to /only-so-far/ until Jay's phone test.

---

## Phase 0. Two decisions (Jay, 2 minutes)

| # | Decision | Recommendation | Why |
|---|---|---|---|
| 0.1 | Credit on A Whisper Of Ruin: **Jay Trainer Band** or **Jay Trainer** | Jay Trainer Band | Matches the WAV masters, the 2019 band site and the album page's own credits ("performed by the Jay Trainer Band"). Apple's listing under Jay Trainer is a distribution quirk. |
| 0.2 | AI crawlers: allow the **search** bots only, or search **and** training bots | Allow search bots. Block training bots if you'd rather your writing not train models. | Search bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot, Googlebot, Bingbot) are how AI answers cite you. Blocking training bots (GPTBot, ClaudeBot, Google-Extended, CCBot) doesn't stop AI search from citing you. |

Done when: both answers are written into this file under "Decisions log" at the bottom.

---

## Phase 1. Ship the site changes (Claude, about 20 minutes)

What's being shipped: Codex's 11 files, the gold "New song" button, the album text edit and the llms.txt fix in 1.1.

**1.1 Fix llms.txt (3 one-line edits in `src/llms.txt`).**
- `Total releases: 8 (5 albums, 3 singles)` becomes `Releases on this site: 8 (5 albums, 3 singles)`. A 2010 EP exists that isn't on the site, so "total" is false.
- `Music (full catalogue)` becomes `Music (catalogue)`. Same reason.
- Add one line under Quick Facts: `- **Band:** Jay Trainer Band (Jay's San Francisco band; credited on A Whisper Of Ruin and Last Days Of Summer)`. This tells AI tools that the band and Jay are the same artist.
- Do not add /only-so-far/ yet (ledger #11).
- Done check: no em dashes in `src/llms.txt`, and the file still lists 8 album URLs.

**1.2 Final local check (on the preview at http://localhost:8101).**
- Rebuild the scratchpad copy from the repo's current files.
- Parse every JSON-LD block on every page. Must be 0 errors (it was 0 of 51 last night).
- Open `/`, `/music/`, `/press/`, `/music/a-whisper-of-ruin-deluxe/`. Check page titles and that the gold button sits on the title row.
- Done check: 0 JSON-LD errors, 4 pages look right.

**1.3 Commit (one commit).**
- `git add` the 11 Codex files, `src/llms.txt`, `docs/SEO-GEO-EVALUATION.md` and this plan. Nothing else.
- Message: `SEO and GEO: per-release descriptions, artist identity in structured data, clearer titles, gold New song button`.
- Done check: `git status --short` shows nothing left from these files.

**1.4 Deploy from the clean worktree.**
- In the deploy worktree: check out main detached, delete `_site`, build with `env -u LOCAL_MEDIA_DIR npx eleventy`.
- Confirm there's no `_site/media`. Local videos must never ship.
- `npx wrangler pages deploy _site --project-name jay-trainer-music --branch main --commit-hash <sha>`.
- Push main to GitHub.
- Done check: wrangler prints a deployment URL. `git log origin/main -1` matches the deployed sha.

**1.5 Live checks (Claude, about 5 minutes).**
- Fetch the live `/`, `/press/`, `/music/` and all 8 album pages. Check each page has its new title and its own meta description. No two album pages share one.
- Parse the live JSON-LD on those 11 pages: 0 errors.
- Paste `/music/a-whisper-of-ruin-deluxe/` into https://validator.schema.org. 0 errors. (One page is enough. Every album page uses the same template.)
- Done check: all three pass. If propagation lags, recheck after 1 minute (it did last time).

---

## Phase 2. Cloudflare dashboard (Jay clicks, Claude guides in the side browser, about 15 minutes)

Every step is a toggle or a template. No code.

**2.1 Check AI bots aren't blocked.**
- Dashboard → jaytrainermusic.com → **Security → Bots** (on some accounts it's **AI Crawl Control**).
- "Block AI bots": set it to match decision 0.2. If you chose search bots only, block only the training crawlers by name in AI Crawl Control, and leave search crawlers allowed.
- "Manage your robots.txt" (Cloudflare managed robots.txt): if it's on, it adds AI disallow lines to the live robots.txt. Keep it only if it matches 0.2.
- Bot Fight Mode: leave it on if it's on. Verified search bots get through it.
- Done check: Claude fetches https://jaytrainermusic.com/robots.txt. It has the repo's 5 rules plus only the lines you chose.

**2.2 Redirect www to the bare domain.**
- **Rules → Redirect Rules → Create from template → "Redirect from WWW to root"**. 301, keep the query string.
- The www DNS record must exist and be proxied (orange cloud). Add it as a proxied CNAME to the bare domain if it's missing.
- Done check: Claude fetches `https://www.jaytrainermusic.com/about/` without following redirects. Expect `301` with `location: https://jaytrainermusic.com/about/`.

**2.3 Turn on Crawler Hints.**
- **Caching → Configuration → Crawler Hints: On.** Cloudflare then pings Bing and others through IndexNow whenever pages change, so no sitemap pinging is needed.
- Done check: the toggle shows On.

**2.4 Turn on Web Analytics.**
- **Workers & Pages → jay-trainer-music → Metrics → Web Analytics → Enable.** Cloudflare injects the beacon, so no code changes.
- This gives page views, top pages and referrers (including chatgpt.com and perplexity.ai). That's all the measurement the site needs for now.
- Done check: by the next day the Web Analytics tab shows visits.

---

## Phase 3. Google and Bing search tools (Jay, about 15 minutes, needs his Google account)

**3.1 Google Search Console.**
- Go to https://search.google.com/search-console. Add property → **Domain** → `jaytrainermusic.com`.
- Verify: choose the Cloudflare option and let Google add the DNS TXT record. If that's not offered, copy the TXT record into Cloudflare DNS by hand.
- Done check: the property shows "Ownership verified".

**3.2 Submit the sitemap.**
- Search Console → Sitemaps → enter `sitemap.xml` → Submit.
- Done check: status "Success", 25 URLs discovered (26 once /only-so-far/ is allowed in).

**3.3 Ask Google to index the key pages.**
- URL Inspection → paste the URL → Request indexing. Do it for `/`, `/about/`, `/music/`, `/press/`, `/label/`.
- Not /only-so-far/ until the phone test (Phase 5).
- Done check: each one says "URL was added to a priority crawl queue".

**3.4 Bing Webmaster Tools.**
- Go to https://www.bing.com/webmasters. Sign in → **Import from Google Search Console**. This brings over the site and sitemap in one step.
- Bing's index powers ChatGPT search and Copilot, so this step does double duty.
- Done check: the site and sitemap both appear in Bing.

**3.5 Save the starting numbers.**
- If Search Console already shows past data, export the last 28 days (Performance → Export) and save it as `docs/seo-baseline-2026-12-31.csv`. If it shows nothing yet, write "no data at verification" in the Decisions log. Either is fine.
- Done check: one or the other is recorded.

---

## Phase 4. Make Jay one clear identity across the web (Jay and Claude, about 1 hour)

This is the step that matters most for AI answers. Search engines and AI tools trust what several independent sources agree on.

**4.1 MusicBrainz (Claude researches, Jay makes the edits with his own account).**
- Claude searches https://musicbrainz.org for "Jay Trainer" and "Jay Trainer Band" and reports what exists.
- If Jay Trainer exists: fix the type (Person), area (Pittsburgh), and add URLs (the site, Bandcamp, Spotify, Apple Music, YouTube).
- If not: Jay creates a free account and adds the artist. Releases can be imported from the Bandcamp or Spotify pages with an import tool (for example Harmony), so there's no hand typing.
- Add **Jay Trainer Band** as a separate Group with a "member of" link to Jay. It's credited on A Whisper Of Ruin and Last Days Of Summer (per decision 0.1).
- Done check: Claude reads both MusicBrainz pages back and every fact matches SONG_FACTS.

**4.2 Wikidata (after 4.1, because MusicBrainz gives it a source).**
- Create an item for Jay Trainer: instance of human; occupation guitarist and songwriter; place of birth Pittsburgh; official website; MusicBrainz artist ID; Spotify artist ID `3hCWS43UmCRvCJ3kuhxvJX`; Apple Music artist ID `203270197`; Bandcamp ID `jaytrainer`.
- Only facts with a public source. No dates or claims that aren't in SONG_FACTS (ledger #3).
- Done check: the item saves and shows the identifiers.

**4.3 Link both from the site (Claude, one edit plus a deploy).**
- Add the MusicBrainz and Wikidata URLs to `sameAs` in `src/_data/site.json`. The Person structured data already reads from that list.
- Deploy the same way as 1.4.
- Done check: the live home page JSON-LD lists both URLs.

**4.4 Make the bios match (Jay pastes them, about 20 minutes).**
- Paste the same bio into Spotify for Artists, Apple Music for Artists, Bandcamp and YouTube:

> Jay Trainer is a Pittsburgh guitarist and songwriter who plays blues-rock and acoustic songs. Born and raised in Pittsburgh, he spent twenty years making records in San Francisco before coming home in 2020. He writes and records here and releases music on his own label, Briar Patch Records. jaytrainermusic.com

- Each profile's website link goes to `https://jaytrainermusic.com`.
- Done check: Claude reads each public profile back and confirms the bio and link are there.

---

## Phase 5. Open the signup page (Jay, 5 minutes, then Claude, 10 minutes)

Until this is done, /only-so-far/ stays out of llms.txt, Search Console requests and new links (ledger #11). The home page's "New song" button already links there. That's the open ledger conflict.

- 5.1 **Jay:** on your phone, open https://jaytrainermusic.com/only-so-far/ and sign up with an address you control.
- 5.2 **Jay:** confirm the confirmation email arrives and the subscriber shows in Kit as confirmed.
- 5.3 **Claude:** mark ledger #11 passed in briar-patch-records-vault with the date. Add /only-so-far/ to llms.txt. Deploy.
- 5.4 **Jay:** Search Console → URL Inspection → request indexing for `/only-so-far/`.
- Done check: Kit shows the confirmed test subscriber, and the ledger row says passed.
- If the test fails, Claude makes the button point to `/music/` until it's fixed. That resolves #11 either way.

---

## Phase 6. Measure: day 0 and day 28 (Claude, about 30 minutes each time)

**6.1 Day 0 test, run right after Phase 1.** Google needs days to recrawl, so day 0 after the deploy is effectively the "before".
- The same 8 searches from the evaluation, in 4 engines: Google, Bing, Perplexity (no login needed) and ChatGPT search (Jay's login, or Jay runs those 8).
- That's 32 rows in one table, appended to SEO-GEO-EVALUATION.md. Columns: engine, query, Jay mentioned (y/n), cited URL, any factual error.
- Done check: 32 rows filled.

**6.2 Day 7 (about 2027-01-07).**
- Search Console → Pages: how many of the 25 are indexed. Bing: the same.
- Any page "Discovered, not indexed": request indexing again. Nothing more.

**6.3 Day 28 (about 2027-01-28).**
- Rerun the 32 searches into a second table. Export 28 days from Search Console. Screenshot Web Analytics referrers.
- **Stop rule:** if name searches find the site and AI answers about Jay have no factual errors, stop all site SEO work. What's left is Phase 7.

---

## Phase 7. The real fix for discovery: one Pittsburgh story (Jay, ongoing)

Nothing on the site will make "Pittsburgh blues rock guitarist" searches name Jay. Coverage from other people will.

- 7.1 Pick one true story: Only So Far, written, played, produced, mixed and mastered by Jay in Pittsburgh (never what it means).
- 7.2 Claude drafts a 150-word pitch with a listen link, in the voice guide, with no em dashes.
- 7.3 Take the outlet list from the existing research in `briar-patch-records-vault/research/pittsburgh-scene/` (rock and blues, radio, online communities). Don't build a new list.
- 7.4 Jay sends it from his own email (Claude never sends).
- 7.5 Every piece of coverage gets linked from /press/, which feeds 4.x and 6.x on its own.
- Done check: one pitch sent, and replies tracked in the existing project tracker.

---

## Deliberately cut, and when to add each back

| Cut | Why | Add it back when |
|---|---|---|
| Fable's 96-search experiment | 32 searches answer the same question | The 32 disagree with each other |
| Custom play and click tracking | Cloudflare Web Analytics, Bandcamp and Spotify stats already count listens and visits | Monthly visits pass about 500 and you need to know where plays drop off |
| Shortening the two long album descriptions (Den Of Thieves 242 characters, A Whisper Of Ruin 221) | Google rewrites snippets anyway, and these are visible copy on the page | Search Console shows those pages get views but few clicks |
| More structured-data work | The identity is already correct | 6.3 shows AI answers getting facts wrong |
| Discogs, AllMusic, other databases | MusicBrainz plus Wikidata already feed the knowledge graphs | A Discogs page turns up with wrong facts on it |
| A hosting-level canonical fix in code | The redirect rule in 2.2 covers it | Never |

---

## Order and time

| Phase | Who | Time | Waits on |
|---|---|---|---|
| 0 | Jay | 2 min | nothing |
| 1 | Claude | 20 min | 0.1 |
| 2 | Jay with Claude guiding | 15 min | 0.2 |
| 3 | Jay | 15 min | 1 |
| 4 | Jay and Claude | 1 hr | 1 |
| 5 | Jay, then Claude | 15 min | nothing, do it anytime |
| 6 | Claude | 30 min, three times | 1, then day 7 and day 28 |
| 7 | Jay with a Claude draft | ongoing | 5 |

Total hands-on time for Jay: about 2 hours across two sittings.

## Decisions log

- 0.1: Jay Trainer Band (Jay, 2026-12-31)
- 0.2: Search bots only (Jay, 2026-12-31). Done: all 15 Cloudflare "AI Crawler" bots blocked in AI Crawl Control; Google-Extended and Applebot-Extended disallowed in robots.txt (589a062).
- 3.5: No data at verification (Search Console property new on 2026-12-31). Sitemap last read Sep 4, 2024 with 67 old-site URLs; resubmitted. Bing: site imported from Search Console on jtrainer@gmail.com, sitemap submitted, search data ready in about 48 hours; AI Performance (Copilot citations) 0 over the last 3 months.
- 4.1: MusicBrainz done 2026-12-31 under editor jtrainer3. New Person "Jay Trainer" (https://musicbrainz.org/artist/9994c962-414f-4442-bb04-98617ed521ca): area and birthplace Pittsburgh, links to the site, Bandcamp, Spotify, Apple Music. Jay Trainer Band (8d30a7f7-dbff-4e25-8ec9-603a6fb9a662) now lists Jay as eponymous member plus Instagram, YouTube, SoundCloud. All 9 edits auto-accepted. Release import skipped: Bandcamp dates are upload dates (The Waking Hours shows 2015, not 2006), so importing would need each original CD added by hand; Spotify and Apple already carry the discography.
- 4.2: Wikidata waits for a Wikidata account (anonymous edits publish the IP address).
- 4.3: MusicBrainz URL added to sameAs, live at c678907.
