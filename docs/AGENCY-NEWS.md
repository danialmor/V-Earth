# Agency News extension
Host integration: load `agency-news.js`, mount one instance per global tab:
`VEarthAgencyNews.mount({agencyId: 'esa'|'roscosmos'|'cnsa'|'isro'|'jaxa'|'csa',panel,viewport,onClose})`.
Call `activate()` to show the main viewport, `deactivate()` before switching. API also exposes
`refresh()`, `showLanding()`, `closeReader()`, `destroy()`, `getState()`.
Host supplies the single globe-return action if required. The module has no globe-return button and no Browse button.
Reader has only Back to news. Live partner views have precisely one manual Refresh in main viewport;
snapshot-only views have no deceptive refresh. Automatic checks occur on opening at least 24h after last attempt.
No repeating refresh timer. Public Webb data cached bounded at 75,000 chars and 8 validated items, no personal data.
Shared cache prevents redundant ESA and CSA updates, and both preserve local data when switching tabs.
The default image-only mode hides stories lacking verified reusable media, with an explicit Include news without images switch.
Chronological list, local Show more loaded stories only when applicable, links to official archives without pretending to have full archives.
Editorial selection labels are V-Earth selections of verified science/agency news, not invented popularity.
Source language, publication date, source news link, full image credit and reuse terms shown.
No third-party proxies, image search scraping, private credentials, audio/video or external executable code.
 
## Source audit 2026-12-26 and observed limitations
- ESA generalized feed https://www.esa.int/rss/latest-news-homepage.rss HTTP200, 15,851 bytes, no ACAO. Dated snapshots.
- Roscosmos homepage https://www.roscosmos.ru/ and /press/, /rss/, /rss.xml returned 403; indexed official page six months stale (Russian). Official link only, no current claims.
- CNSA English official news index https://www.cnsa.gov.cn/english/n6465652/n6465653/ HTTP200 26,575 bytes no ACAO; /english/rss.xml 404. Three dated links from English agency site, paraphrased, no original text/media reproduction. Not a complete archive.
- ISRO official archive https://www.isro.gov.in/Archives.html HTTP200 1,129,803 bytes no ACAO; /ISRO_EN/rss.html and /rss.xml 404. Two dated original-source links.
- JAXA press feed https://global.jaxa.jp/rss/press.rdf HTTP200 11,976 bytes no ACAO. Four actual published article links; Japanese-only SLIM explicitly labeled. Original MMX images credited JAXA/NHK are not embedded without a confirmed third-party reuse right.
- CSA Atom https://www.asc-csa.gc.ca/rss/default_eng.xml HTTP200 14,419 bytes no ACAO. Three dated CSA snapshots; no CSA-owned image embeds because non-commercial restrictions and photo credits vary.
- ESA/Webb joint NASA–ESA–CSA science release feed https://esawebb.org/news/feed/ HTTP200 11,353 bytes, ACAO * on Origin https://danialmor.github.io. This is a joint mission publication, not general ESA or CSA news. Only ESA and CSA tabs include it, with explicit separate labels. Image credits dynamically validated on official image page, official URL allowlist, response size cap, 12-second timeout. RSS provides latest loaded items, not archive pagination. Fallback two Webb snapshot records are verified.
 
## Images
ESA Standard Licence permits educational, editorial and informational use, no endorsement or advertising:
https://photolibrary.esa.int/terms-and-conditions/
Two ESA image assets embedded for informational preview (not promotional design):
https://www.esa.int/media/hera-image-of-didymos-and-dimorphos-from-17-km-away (credit ESA), original PNG HTTP200 221,397 bytes;
https://www.esa.int/media/about-us/directorates/science/bepicolombo/esa-and-jaxa-celebrate-bepicolombo-s-orbiter-separation (credit ESA–J. Mai), official fit_large WebP HTTP200 164,298 bytes.
The latter also illustrates the separate JAXA release concerning the joint mission; caption/summary explains event date and source.
ESA/Webb imagery under default CC BY 4.0 with exact credits; source https://esawebb.org/copyright/.
Two previously verified official JPEGs (157,394 and 321,813 bytes) and exact image-page credits.
All media are original publisher URLs; no copying, cropping or reinterpretation.
Snapshot counts: ESA 4 own articles (2 images) + 2 Webb partnership articles (2 images);
CSA 3 own articles (text-only) + 2 Webb partnership articles (2 images);
JAXA 4 own articles (1 image from verified ESA partner); CNSA 3 and ISRO 2 text-only; Roscosmos official link only.
 
## QA
`node tests/agency-news.cjs` passed in Node v24. Tests include source isolation, media restrictions and URL checks,
bounded cache validation, one Refresh, no Browse, 24-hour automatic open checks, cross-agency shared cache, offline fallback, image toggle and globe preservation.
Browser/iPad verification belongs to host integration QA.

## Text-only defaults (follow-up)
Russia, China, and India open with the existing Include news without images checkbox checked, while ESA, JAXA and CSA retain image-first defaults. CNSA and ISRO display verified dated news immediately. Manual changes apply for the open view (side and main checkboxes synchronized); fresh entry restores text-first for the three requested agencies. Roscosmos displays prominent official link and exact 403 limitation, not fabricated news. Other image-first agencies continue to honor the manual filter. Searched Commons for CNSA mission imagery; exact Tianwen-2 article-associated file claims public domain from image sequence alone and third-party media-derived files have uncertain authority, so no additional imagery is embedded.

## Grouped News navigation (0.5.62)
All eight official/agency sources are selectable under the single News tab, with independent module instances and date-aware refresh policies. The last selected source is revisited on reopening News. Hidden agency landing DOM and unchanged image elements are retained while switching; the previously approved three text-first agencies still restore their default on entry. No extra feed requests solely from changing tabs within the 24-hour window.
