# Why kotsukotsu works this way

This is the original 0.1.0 overview. See the [searchable 0.2.0 guide](Field-guide.html) or [PDF edition](../output/pdf/kotsukotsu-field-guide.pdf) for the full decision register, guided setup and notification behaviour.

**Design question**  
Can someone who is tired, stuck between tasks or unsure where to begin find a useful next action in a few seconds, change it without a penalty, and see evidence of what they actually did?

The app treats starting, continuing, switching and returning as separate problems. A person can benefit from reminders and still find an unexpected interruption costly. A visible timer can be useful on Monday and uncomfortable on Friday. Every support has an exit. No one needs to declare a diagnosis.

## How to read the evidence

Each row below covers an identifiable part of the experience. Each of the four reference columns links to a source. A psychology paper supplies a finding, theory or design question. A biological observation suggests an analogy. Games and other products supply precedents for interactions and tone. Only the first column of references addresses psychological evidence directly. The analogies carry no claim about human treatment.

The specific visual treatment, story, copy, button positions, calendar defaults, durations and milestone thresholds are prototype choices. A study about attention cannot establish that a particular green, a 15-minute delay or an illustrated cat is optimal. Engineering decisions such as the compiler, APK signature, permissions and data format have separate technical constraints described [below](#platform-decisions).

### Open the app and orient

| Decision and purpose | Psychology | Game | Biology or ecology | Other interface |
| --- | --- | --- | --- | --- |
| The name means little by little. A stationary valley, path and cat mark the place to return to. The launcher repeats the cat. No cinematic or tutorial blocks entry. | [Recognition of pictures][pictures] | [A Short Hike][hike] uses a legible landscape and marked trails | [Landmarks in bee navigation][bees] | [Finch][finch] gives the day a familiar companion |
| Ink-green text, warm paper, mint highlight, restrained yellow for the next item and clear empty space. Use one strongest contrast for the action. | [Target and distractor colour in visual search][colour] | [Unpacking][unpack] groups familiar objects | [Selective visual attention in flies][visual] | [Android appearance controls][dark] |
| Rounded Nunito type, short verb labels, large targets and a text label beside a pixel symbol. Preserve text and structure when artwork disappears. | [Picture recognition][pictures] and [autistic technology design][participation] | [Stardew Valley][farm] uses representational item art | [Stable visual markers][bees] | [Finch area symbols and names][areas] |
| Today, Plan, Add, Areas and Progress stay in fixed positions. Sheets put the active choice above its context. Close and Android Back dismiss it. | [Serial recall and working memory][memory] | [Unpacking][unpack] keeps rooms spatially coherent | [Landmark navigation][bees] | [TickTick task and calendar modules][tick] |
| Five editable examples show the whole loop without a questionnaire. Keep, edit or clear unedited examples. No prefilled wins. | [Autonomy and competence][sdt] | [A Short Hike][hike] permits a self-chosen route | [Seeds respond to appropriate conditions][seed] | [Finch onboarding][finch] |
| A full date, Monday-first strip, selected pill, activity dots, month jump and a Today shortcut externalize the current place in time. | [Prospective memory in adults with ADHD][adhdpm] | [Cozy Grove][grove] uses day-by-day play | [Daily biological rhythms][clock] | [Google Calendar][calendar] |

### Decide and plan

| Decision and purpose | Psychology | Game | Biology or ecology | Other interface |
| --- | --- | --- | --- | --- |
| The next card presents one action. Prioritise ongoing focus, a current time window, an upcoming start, an untimed item and then older items. A 15-minute grace period is a testable default. | [Organisation and planning in adult ADHD][adhd] | [A Short Hike][hike] offers a marked path alongside exploration | [Selective visual attention][visual] | [Microsoft To Do My Day][myday] |
| Retain the full checklist, optional one-thing view, steps already checked and a way back to the whole day. No silent rollover of overdue work. | [Autistic inertia and first steps][inertia], [working memory][memory] | [Unpacking][unpack] isolates one object at a time | [Flower constancy][flower] | [My Day][myday] |
| Custom areas, consistent symbols, a personal reason and optional weekly check-in counts. Make each job, qualification, relationship or care responsibility independently visible. | [Self-determination theory][sdt] | [Stardew Valley skill tracks][skills] | [Distinct activity niches in time][niche] | [Finch self-care areas][areas] |
| Area filtering, calendar dots, a dated agenda and a routine library separate a schedule from its occurrences. | [External reminders and intention offloading][offload] | [Stardew Valley][farm] gives activities their own contexts | [Food-cache memory in chickadees][cache] | [TickTick][tick] |
| Central plus, optional templates, minimal mandatory entry, quick one-off choice and persistent save button. Start from the selected day or area. | [Making a concrete plan][plans] | [A Short Hike][hike] allows short detours | [Landmarks anchor a route][bees] | [Todoist quick task entry][tasks] |
| Daily, selected weekdays, every N days, monthly or one-off. Start and end limits, shorter-month clamping, optional time and first-date overlap hint. Support rotating work and irregular needs. | [Habit formation in recurring contexts][habit] and [ADHD planning][adhd] | [Cozy Grove][grove] grounds tasks in recurring days | [Circadian cues][clock] and [temporal niches][niche] | [Todoist recurrence][repeat] |
| A cue field and verb-led title let a person define “after I do X, I will do Y”. A time is optional. | [Implementation intentions][ifthen] and [prospective memory review][pmm] | [Stardew Valley][farm] associates tools and situations with actions | [Seed germination cues][seed] | [Todoist task details][tasks] |
| Break a routine into named steps. Show the next unfinished one with the whole sequence available on demand. | [First-hand accounts of inertia][inertia], [task switching][switch] | [Unpacking][unpack] builds a room from single placements | [Recruitment along chemical trails][ants] | [TickTick task organisation][tick] |
| Move just one occurrence, pick a quick delay, skip, pause, archive, restore or reopen. Keep previous schedules and reviewed actions for comparison. | [A missed opportunity in a habit study][habit], [self-compassion and motivation][compassion] | [Pikmin 4 rewind][rewind] | [Dormancy and favourable conditions][seed] | [Todoist recurring tasks][repeat] |

### Start, sustain and change activity

| Decision and purpose | Psychology | Game | Biology or ecology | Other interface |
| --- | --- | --- | --- | --- |
| A user-defined small version counts equally yet remains identifiable. Low energy brings it forward. A two-minute trial is optional and ending it never awards an automatic win. | [Inertia][inertia], [autonomy][sdt] | [A Short Hike][hike] allows a short excursion | [Different germination requirements][seed] | [Finch goal choices][finch] |
| A finite focus circle, time estimate, optional hidden seconds, pause, five-minute extension and an explicit finish. Keep the step separate from elapsed time. | [ADHD timing meta-analysis][timing] and [self-direction][sdt] | [Unpacking][unpack] supports self-paced play | [Activity rhythms and timing][clock] | [TickTick focus timer][tick] |
| Save progress per occurrence. A compact resume bar survives navigation and the timer survives restart. Confirm before replacing another timer. | [Interruption recovery review][interrupt] | [Pikmin 4 rewind][rewind] makes earlier state recoverable | [Retrieving stored food][cache] | [TickTick task and focus views][tick] |
| Save a thought into today’s reflection while the timer continues. Show the later timed task to help anticipate transitions. | [Planning and intrusive thoughts][plans], [switch costs][switch] | [Cozy Grove][grove] interleaves small errands | [Cached resources for later retrieval][cache] | [Todoist capture][tasks] |
| Time reminders per routine, optional 5–30 minute lead, direct opening of the intended occurrence and lock-screen privacy flag. | [ADHD prospective memory][adhdpm], [intention offloading][offload] | [Cozy Grove][grove] uses scheduled returns | [Environmental time cues][clock] | [Google Calendar events][calendar] |
| Limit follow-up to one after 15 minutes. A 10-minute snooze replaces pending cues for that occurrence. Suppress closed and actively focused items. Avoid random interruptions. | [Attention cost of notifications][cost] | [A Short Hike][hike] leaves pacing with the player | [Habituation after repeated stimulation][hab] | [Digital Wellbeing focus scheduling][well] |
| Alerts off initially, editable overnight quiet hours, no forced sounds or vibration pattern, optional precise alarm access. Quiet hours also apply to timer alerts. | [Sensory experience and participation][sensory], [auditory attention in autistic adults][auditory] | [Unpacking][unpack] provides a low-pressure precedent | [Daily activity and rest rhythms][clock] | [Digital Wellbeing][well] |
| Static scenes and feedback, simpler visuals, dark appearance, larger type, 12/24-hour choice and story toggle. No flashing, forced haptics or animated reward. | [Sensory processing research][sensory] and [participatory design][participation] | [Unpacking][unpack] uses a quiet domestic setting | [Visual selection][visual] | [Android dark theme][dark] |

### Learn and return

| Decision and purpose | Psychology | Game | Biology or ecology | Other interface |
| --- | --- | --- | --- | --- |
| Check off directly or inside focus, show done and skipped separately, update day totals, and offer Undo. Skips leave the denominator. | [Progress monitoring meta-analysis][monitor], [self-compassion][compassion] | [Pikmin 4 rewind][rewind] | [Records of growth across variable conditions][rings] | [Microsoft To Do][myday] |
| Daily energy words and optional free text. Read notes against dates and preserve what helped. The prompt avoids drawing conclusions about mental health. | [Affect labelling experiment][label] and [self-monitoring][monitor] | [Unpacking][unpack] evokes memory through ordinary objects | [Growth rings reflect local conditions][rings] | [Day One review by date][dayone] |
| Seven and 28 days, equivalent preceding periods where available, daily counts, active days, small versions, area shares, recent check-ins and weekly goals. Show output separately from consistency. | [Monitoring goal progress][monitor] and [goal revision][revision] | [Stardew Valley skills][skills] | [Tree-ring chronology][rings] | [TickTick habits and statistics][tick] |
| A 28-day routine view distinguishes open, unscheduled, skipped, small and full. Tap a day for corrections. Prompts invite an experiment with a smaller action. | [Habit formation varies across people][habit] and [feedback and goal revision][revision] | [Pikmin 4 rewind][rewind] | [Variation in growth across seasons][rings] | [Day One history][dayone] |
| Sumi’s eight optional scenes unlock at 0, 1, 3, 7, 12, 20, 35 and 50 total check-ins. Earlier pages are readable. Missed days never make the cat sick. No daily reset or leaderboard. | [Autonomy and intrinsic motivation][sdt] and [the appeal of games][gamepsych] | [A Short Hike][hike] and [Cozy Grove][grove] | [Growth accumulates over time][rings] | [Finch companion][finch] |
| Local save, explicit file export, validated restore with a count preview, destructive-action confirmation and a visible failure message. Keep custody with the user. | [Offloading intentions][offload] and [autonomy][sdt] | [Pikmin 4 rewind][rewind] is the recovery precedent | [Cache retrieval][cache] | [Day One backup and JSON export][backup] |

## Evidence boundaries

- The [adult ADHD trial][adhd] tested a structured multiweek intervention. A planner can borrow its organisational targets. Its results cannot be transferred to this software. The [timing synthesis][timing] studies performance on timing tasks, distinct from whether a countdown helps someone cook dinner.
- [Buckle and colleagues][inertia] describe experiences of starting, stopping and changing activity. Some people find prompting helpful, while a demand can make initiation harder. Their interviews motivate choice and reversible actions. The participants did not test this app.
- The [habit study][habit] followed specific behaviours in daily contexts. Its observation about a missed opportunity supports testing a forgiving design. There is no universal habit deadline. Small versions and full completions can differ greatly in effort.
- [Monitoring][monitor] is a useful candidate mechanism. Counts here measure recorded events. They cannot estimate personal worth, symptoms, competence, habit automaticity or time actually spent.
- [Participatory design research][participation] is a reason to test with autistic people, including people with different communication and sensory preferences. This prototype has had engineering checks only. There has been no clinical validation, co-design trial or exhaustive review of cognitive psychology.

## Platform decisions

The Android shell bundles a local WebView, font, art and scripts. It requests no network, contacts, microphone, location or broad storage access. App data lives in private preferences. A user-selected file goes through the [Android document picker](https://developer.android.com/training/data-storage/shared/documents-files). Exported JSON is readable by anyone with the file.

The [notification permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission) is requested in response to enabling alerts. The [AlarmManager rules](https://developer.android.com/develop/background-work/services/alarms) govern exact access, idle delays and rescheduling. A single next alarm covers routine and focus events. Boot, package updates, time changes and the next app open recalculate it. Delivery can still be delayed, suppressed by the OS or missed, especially after a force-stop. This is unsuitable for safety-critical timing.

## What to evaluate next

1. Give someone a real, inconvenient task. Can they find a plausible first step without an explanation? Ask whether the next-card choice felt helpful or pushy.
2. Try a switch between two real activities. Compare no reminder, a lead reminder, and a reminder at the scheduled time. Record unwanted interruptions separately from helpful starts.
3. After a missed day, ask the person to move one item and resume another. Watch for confusion between the date and the repeating rule.
4. Compare a week of small-step use with a week without it, if the person wants to. Ask what counted as meaningful progress. Do not infer that a change in check-ins caused better functioning.
5. Check TalkBack reading order, larger system font sizes, switch access, colour perception, sensory comfort and long-term notification fatigue on real devices before moving beyond a prototype.

[adhd]: https://pubmed.ncbi.nlm.nih.gov/20231319/
[adhdpm]: https://pubmed.ncbi.nlm.nih.gov/22660916/
[timing]: https://pubmed.ncbi.nlm.nih.gov/34923055/
[inertia]: https://pmc.ncbi.nlm.nih.gov/articles/PMC8314008/
[sensory]: https://pmc.ncbi.nlm.nih.gov/articles/PMC9201716/
[auditory]: https://pubmed.ncbi.nlm.nih.gov/26778164/
[participation]: https://pubmed.ncbi.nlm.nih.gov/37249696/
[habit]: https://doi.org/10.1002/ejsp.674
[ifthen]: https://doi.org/10.1016/S0065-2601(06)38002-1
[pmm]: https://pubmed.ncbi.nlm.nih.gov/25639373/
[monitor]: https://pubmed.ncbi.nlm.nih.gov/26479070/
[offload]: https://pubmed.ncbi.nlm.nih.gov/25404057/
[sdt]: https://pubmed.ncbi.nlm.nih.gov/11392867/
[cost]: https://pubmed.ncbi.nlm.nih.gov/26121498/
[compassion]: https://pubmed.ncbi.nlm.nih.gov/22645164/
[plans]: https://pubmed.ncbi.nlm.nih.gov/21688924/
[interrupt]: https://pubmed.ncbi.nlm.nih.gov/34273814/
[revision]: https://pubmed.ncbi.nlm.nih.gov/18457497/
[gamepsych]: https://pubmed.ncbi.nlm.nih.gov/22173739/
[label]: https://pubmed.ncbi.nlm.nih.gov/17576282/
[memory]: https://pubmed.ncbi.nlm.nih.gov/15327636/
[switch]: https://pubmed.ncbi.nlm.nih.gov/12639695/
[colour]: https://pubmed.ncbi.nlm.nih.gov/8762762/
[pictures]: https://pubmed.ncbi.nlm.nih.gov/1003125/
[clock]: https://www.nigms.nih.gov/education/fact-sheets/Pages/circadian-rhythms
[seed]: https://extension.psu.edu/seed-and-seedling-biology
[rings]: https://www.nps.gov/articles/archeology-dendrochronology.htm
[flower]: https://pubmed.ncbi.nlm.nih.gov/28307574/
[ants]: https://pubmed.ncbi.nlm.nih.gov/25233585/
[niche]: https://pubmed.ncbi.nlm.nih.gov/37839797/
[hab]: https://pubmed.ncbi.nlm.nih.gov/18854219/
[cache]: https://pubmed.ncbi.nlm.nih.gov/39236187/
[bees]: https://pubmed.ncbi.nlm.nih.gov/31614833/
[visual]: https://pubmed.ncbi.nlm.nih.gov/33177231/
[hike]: https://www.ashorthike.com/
[farm]: https://www.stardewvalley.net/about/
[skills]: https://stardewvalleywiki.com/Skills
[unpack]: https://www.unpackinggame.com/
[grove]: https://store.steampowered.com/app/1458100/Cozy_Grove/
[rewind]: https://www.nintendolife.com/news/2023/06/pikmin-4-will-let-you-erase-your-mistakes-with-a-handy-new-rewind-mechanic
[well]: https://support.google.com/android/answer/9346420?hl=en
[dark]: https://support.google.com/accessibility/android/answer/6151800?hl=en
[calendar]: https://support.google.com/calendar/answer/72143?co=GENIE.Platform%3DAndroid&hl=en
[dayone]: https://dayoneapp.com/features/on-this-day/
[backup]: https://dayoneapp.com/guides/premium-subscription/day-one-pricing-features-guide/
[tick]: https://help.ticktick.com/articles/7054286604315131904
[finch]: https://help.finchcare.com/hc/en-us/articles/42149821015693-New-User-Guide
[areas]: https://help.finchcare.com/hc/en-us/articles/37780731973133-Self-Care-Areas
[myday]: https://support.microsoft.com/en-us/todo/plan-and-connect-with-microsoft-to-do
[tasks]: https://www.todoist.com/help/todoist/features/introduction-to-tasks-080OAXric
[repeat]: https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV

