# Coding Stats rework: discussion and open questions

Status: step 1 and the blog half of step 3 were built on 2026-12-28. The rest is a proposal, not approved to build.

- Names merge in `src/lib/helpers/projectNames.ts`, a short list in code instead of a table. Folders with no project become "Odds and ends".
- `/api/weekly-summary?end=YYYY-MM-DD` gives the week for the blog: project names and hours, and whether the week is final.
- `/api/total-time?project=a&project=b` gives all the time WakaTime has counted, overall and per project, for the 10,000-hour line on the blog and the totals on the stand-up. `null` means WakaTime was still counting.
- The nightly job also repairs any of the last seven days that an earlier run missed.
- The stand-up shows each project's total so far, saved with the edition that morning. It doesn't show hours per day.
- The blog also shows the progress to 10,000 hours and the week's rank in Thailand on WakaTime.

## Decisions waiting: our own tracking and the burnout goals

Raised by Cesar on 2026-12-28. Nothing here is approved to build. The two belong together: the goals say what has to be measured, and that decides whether WakaTime is enough.

**The idea.** Record heartbeats on the Mac in SQLite, clean them up there, then save each day's totals in the free Supabase database that already feeds this site. Agents open scratch folders and small one-off repos that WakaTime files as separate projects. We know which project started them, so we can do that better.

**Settled**

- Hours with agents count as Cesar's hours, in every total. His words: "it's kind of like the same thing".
- Project names and hours may be public. File names and branches may not.

**What we know about WakaTime's numbers** (week of December 20 to 26)

- The total holds up: 73 hours, with no overlapping sessions counted twice, and Cesar says it feels right.
- 47 of the 73 hours have no language ("Other"). WakaTime's leaderboard leaves them out, so it shows 24.7.
- 4.9 hours (7%) ended up in "Odds and ends". That's the most our own tracking could move to the right project.
- Media Claw's saved days add up to 176 hours, but WakaTime's own total says 166. Unexplained. The stand-up uses WakaTime's total.

So attribution alone is a small win. The stronger reason to track it ourselves is the goals: when Cesar was working, as opposed to an agent carrying on without him.

**To decide, in this order**

1. **What is a goal?** Hours a day, a time to stop, days off, or a mix. Sunday December 27 shows why it matters: about 6.6 hours, more than half of them outside the 10:00 to 18:00 band on the chart.
2. **Does an agent working while Cesar is away count against a goal?** It counts in the totals. Suggested for the goals: no, or a long job started before bed reads as a late night.
3. **How does 10,000 hours sit beside a limit?** One rewards more, the other rewards stopping. Suggested: 10,000 is a distance with no deadline, and the weekly verdict is about the limits only.
4. **Is WakaTime's data enough for those goals?** If yes, stop here. If not, build step 4 below beside WakaTime, and compare for a few weeks before switching.
5. **Who sees the verdict?** Suggested: private first.

## Why rework it

Coding Stats shows how many hours were coded. Its new purpose has three parts:

1. **Help you work the way you decided to.** Whoever hosts it sets their hours and limits. It shows whether they kept to them, so it helps prevent burnout. Most coding dashboards quietly reward doing more; this one should be able to reward stopping.
2. **Be the evidence behind the writing.** The daily stand-up says what happened each day and the Code with Cesar blog looks back on the week. Coding Stats adds where the time went, automatically.
3. **Credit work to the right project.** Agents create one-off folders that WakaTime counts as separate projects.

## How it works today

- WakaTime collects the activity. A GitHub Actions job every 45 minutes or so asks the site to fetch today's data into Supabase. Another fetches yesterday again at 01:01 UTC, once the day is final.
- The site reads Supabase. The dashboard is public. Project pages, iterations and the data behind them are for the owner only (since 2026-12-27).
- Activity comes from more than one Mac.

### How big is the attribution problem?

Last 30 days, 154.6 hours, measured 2026-12-27:

| Group                                                                  | Hours       | Share        |
| ---------------------------------------------------------------------- | ----------- | ------------ |
| `scratch-<date>-<id>` folders                                          | 2.9         | 2%           |
| Review folders (`review`, `rev1`, `rev2`, `codex-review`, `rev-codex`) | 1.3         | 1%           |
| Catch-alls (`code`, "empty project")                                   | 2.7         | 2%           |
| **Total**                                                              | **about 7** | **about 4%** |

Separately, one project can appear under two names, such as `khun-speak` and `khun-speak-app`.

This is a small share, so it doesn't justify a new collector by itself. The goals feature might.

## Proposal

Each step is useful alone, and the work can stop after any of them.

### 1. Merge names inside Coding Stats

A table maps stray names to projects, applied when data is read. It fixes past data too, needs no new collection, and shows how much of the problem is left. WakaTime's own `[projectmap]` setting can also rename folders by path before anything is sent, but only from then on.

### 2. Goals and a weekly verdict

- Settings for the host: working hours, days off, a daily maximum, time zone.
- One main number: the share of time inside the chosen hours. Late nights and worked days off are shown plainly.
- A weekly verdict: did you keep the deal you made with yourself?

A dashboard only tells you afterwards. A nudge at the end of the day needs something on the Mac, and comes later if at all.

### 3. One small summary for the other sites

Coding Stats publishes one compact summary per day and per week: hours by project, time inside and outside the chosen hours, and the verdict. Both sites read that and nothing else.

- **Blog:** a chart of the week's hours by project on each Sunday entry, saved with the entry so it never changes later.
- **Stand-up:** each project's total so far, saved that morning.
- **Links back:** each links to the matching day or week in Coding Stats.

Hours are context, not a score. A 20-minute fix can matter more than a 10-hour slog.

### 4. Our own collector, beside WakaTime

1. WakaTime's command line tool can send heartbeats to a second address (`[api_urls]`). A small collector on the Mac saves them in SQLite.
2. Every hour a script credits stray folders to their parent project and sends clean totals to Supabase. It redoes the last two days each time, which replaces the daily check.
3. The site keeps reading Supabase, so it doesn't matter that the laptop sleeps or changes address.

Why on the Mac: the agents' session records are there, and they may show which project a folder came from.

Run both for a few weeks and compare. Replace WakaTime only if ours is better.

**Costs:** we turn heartbeats into hours ourselves, every Mac needs a collector, and it is one more thing to keep running.

## Options considered

| Option                                         | Recommendation                        | Why                                                                                            |
| ---------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Merge names only                               | Do first                              | Cheap, and fixes past data                                                                     |
| Local collector, then Supabase                 | Do later, beside WakaTime             | Best clues for attribution, and raw data for goals                                             |
| Heartbeats straight to a remote database       | No                                    | Loses the clues that exist only on the Mac                                                     |
| Replace WakaTime now                           | No                                    | Risks gaps before ours is proven                                                               |
| Store the data in this GitHub repo             | No                                    | The repo is public, so file names would be too, and hourly commits would each trigger a deploy |
| Site reads the laptop's database directly      | No                                    | The laptop isn't always on and its address changes                                             |
| Self-host Wakapi, a WakaTime-compatible server | Look at it before writing a collector | It can run beside WakaTime, but we'd still add the attribution ourselves                       |

## Token efficiency

A requirement for building it and for running it.

**Running**

- No AI in collecting, cleaning, goals or charts. They are plain scripts with fixed rules, so the hourly job costs no tokens.
- The stand-up and blog agents get the finished summary, never raw heartbeats or the full API responses. One week of the current summaries API is about 100 KB; aim for under 2 KB a day.
- Charts are drawn by code from the summary. The agent only writes words about them.
- A folder the rules can't place goes on a short list for the owner to settle once. The answer becomes a rule.

**Building**

- One step per session, starting from this document instead of the old conversation.
- Settle the open questions for a step before any code.
- Test against a small saved sample of data, not live responses.
- Skip a step if the one before it already solved the problem.

## Privacy

- Project names and hours may be public. File names and branches are for the owner only, in the site, the database and any summary.
- The summary for the other sites includes only projects marked public. The stand-up's `projects.json` already holds such a list; keep one list, not three.
- Raw heartbeats stay on the Mac. Only totals leave it.

## Open questions

**To decide**

1. What are the goals: hours per day, allowed times, days off, or all three?
2. Decided 2026-12-28: agent time counts in the totals. Whether it counts against a goal is still open (see "Decisions waiting").
3. Is the weekly verdict public or private? Suggested: private first.
4. Decided 2026-12-28: the stand-up shows each project's total so far, and nothing else.
5. Is "customizable by the host" about people running their own copy, or several people sharing one site? Suggested: own copy only.
6. Which project names should merge?

**To find out**

1. What creates the `scratch-<date>-<id>` folders, and do session records link them to a parent project?
2. Can heartbeats tell a person's time from an agent's reliably enough for goals?
3. Do heartbeats sent to a second address wait and retry if the collector is down?
4. Can heartbeats reproduce WakaTime's AI line and token numbers, or do those still have to come from WakaTime?

## Suggested first session

Step 1 is built. Go through "Decisions waiting" in order, starting with the goals. Before planning step 4, answer the first two "to find out" questions with a short, read-only look at the Mac.
