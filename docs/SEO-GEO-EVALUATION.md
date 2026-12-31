# Jay Trainer Music search and discovery

December 30, 2026. Production baseline before local edits. Primary goal is a first listen, followed by confirmed email signup. Track booking and press separately.

## What the live site exposes

All 25 sitemap URLs returned 200 directly with a matching canonical, an H1, a unique title and at least one inbound link from another page. No noindex directives found. All 51 JSON-LD blocks parsed. Eight releases shared one generic description. Public access does not establish indexing.

[Robots](https://jaytrainermusic.com/robots.txt) allows public pages under the wildcard rule, including search crawlers. Actual Cloudflare treatment of Googlebot, Bingbot, OAI-SearchBot and PerplexityBot is unverified. HTTP redirects to HTTPS. The www About page returns 200 with a non-www canonical. Both hostnames appeared in results. Check selected canonicals before adding a host redirect.

The Southern Winds preview returned 200 and audio/mpeg. No playback or signup analytics integration was evident in the inspected source. The Only So Far form requires a dedicated Kit form ID. No subscriber was created. Account configuration, delivery and confirmed subscriptions remain unverified.

## Repeatable public search sample

One general web search per exact phrase. Count official links for name searches and artist mentions for discovery. These are returned samples, not ranked Google results or independent AI-engine tests. Some snippets used older copy.

| Search | Result |
| --- | --- |
| Jay Trainer Pittsburgh guitarist official music | About, home, press and label appeared |
| Jay Trainer Only So Far Pittsburgh song | Official site appeared, song page absent |
| Jay Trainer A Whisper of Ruin track list | Album and story appeared |
| Jay Trainer press kit booking contact | No official site result in sample |
| Pittsburgh independent blues rock guitarists original music | No Jay mention |
| Pittsburgh blues rock singer songwriters guitar driven rock | No Jay mention |
| independent guitar driven blues rock albums San Francisco live acoustic tracks | No Jay mention |
| Pittsburgh guitarists influenced by Jimi Hendrix and Jeff Beck | No Jay mention |

Three of four name searches surfaced the site. None of four discovery searches mentioned Jay. Use these as leads, not estimates of market share.

## Local changes and identity decisions

- Use existing release descriptions for search and social previews. Give home, press and Only So Far more specific titles. Link to electric and acoustic starting points and connect the 2019 album to its story.
- Identify Jay as a person and the label separately. Use the band on Last Days Of Summer and A Whisper Of Ruin based on [project credits](SONG_FACTS.md). The latter also appears on Jay's solo Apple profile. Confirm preferred display credit before publishing. Use the solo artist for the remaining six. [Schema.org artist types](https://schema.org/byArtist)
- Remove the unsupported search action and synthetic January 1 modification dates. Encode track lengths as [ISO durations](https://schema.org/duration). [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## External profiles

[Bandcamp](https://jaytrainer.bandcamp.com/) identifies Jay in Pittsburgh. [Spotify](https://open.spotify.com/artist/3hCWS43UmCRvCJ3kuhxvJX) and [Apple Music](https://music.apple.com/us/artist/jay-trainer/203270197) show the artist name. Apple lists Of The Sun under 2010, which matches digital distribution. Preserve 2008 as the CD release. Avoid calling the eight on-site releases the entire catalog. Check profile bios, official links and current listening destinations in the artist dashboards. No external edits made.

Suggested profile copy where needed

> Jay Trainer is a Pittsburgh guitarist and songwriter who plays blues-rock and acoustic songs. He spent twenty years playing in San Francisco before returning to Pittsburgh in 2020. He records there and releases music on his own label, Briar Patch Records.

## Measurement and stopping rules

1. Before publication, inspect Google Search Console and Bing Webmaster Tools for the 25 URLs, especially /only-so-far/ and /press/. Save 28 days of clicks and impressions split by name versus discovery. Mark unavailable data unknown. Confirm the dedicated Kit form and test delivery with an authorized test address.
2. Verify one player start per actual play session and one outbound streaming click per action across soft navigation. Count confirmed Kit signups separately from form submissions. Keep email addresses out of analytics. Record raw counts and referral sources.
3. Run the eight searches separately in Google, Bing, ChatGPT Search and Perplexity before publication and 28 days after. Record engine, date, answer presence, Jay mention, factual errors, cited URL and correct destination. Repeat disputed answers. Keep AI citations separate from visits.
4. After deployment check the rendered markup, then inspect indexing after seven days. If identity is accurate and relevant pages are accessible, stop schema work. If discovery remains weak, prioritize one genuine Pittsburgh performance or recording story with a listening link and relevant local coverage. If traffic arrives without plays, inspect the player path first. Avoid attributing changes to an individual edit from this small sample.

## Day 0 results, 2026-12-31 (after deploying `cc3bd30`)

Run by Claude in a real browser tab, US English, signed out. Scripted Bing requests without a browser return junk results, so do not use them. "Official" is the rank of jaytrainermusic.com among organic results. Google has not recrawled yet: its snippets still show the old title "Jay Trainer: Music".

| # | Search | Google official | Google AI Overview | Bing official | Bing mentions Jay |
| --- | --- | --- | --- | --- | --- |
| 1 | Jay Trainer Pittsburgh guitarist official music | #1, #4 | Accurate: Pittsburgh guitarist, Briar Patch Records, links the site | #1, #2 | Yes |
| 2 | Jay Trainer Only So Far Pittsburgh song | #1, #7 | Says no song "Only So Far" exists (expected: the page is held back until the signup test) | #1, #2 (blog, home) | Yes |
| 3 | Jay Trainer A Whisper of Ruin track list | #1, #3, #5, #8 | Accurate 15-track list from the site | #1, #2 | Yes |
| 4 | Jay Trainer press kit booking contact | #1, #2, #3, #7 | Accurate, but repeats the contact page line "A contact form is on the way" | #1 contact, #2 press | Yes |
| 5 | Pittsburgh independent blues rock guitarists original music | none | No mention | none | No |
| 6 | Pittsburgh blues rock singer songwriters guitar driven rock | none | No mention | none | No |
| 7 | independent guitar driven blues rock albums San Francisco live acoustic tracks | none | No mention | none | No |
| 8 | Pittsburgh guitarists influenced by Jimi Hendrix and Jeff Beck | none | No mention | none | No |

**Score:** name searches 8 of 8 (both engines put the site at #1), discovery searches 0 of 8. No factual errors in any AI answer.

**Not run yet:** Perplexity and ChatGPT both need Jay signed in (Perplexity now asks for sign-in before answering). Rerun all 32 on about 2027-01-28.

**Findings to act on:**
- The site already wins on Jay's name. The gap is only discovery, as expected. That's Phase 4 (identity) and Phase 7 (press) work, not more on-page SEO.
- Google's AI tells people asking about booking that "a contact form is on the way" (from `src/contact.njk` line 40). It's accurate, but it's a weak answer for a booker. Decide whether to ship the contact form or change that line.
- Only So Far is invisible to search until Phase 5 opens the page.
