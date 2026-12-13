# Tier 3 – If-Then Rules

Rule-based, no AI.

| ID (internal) | Prio | If | Then | Snippets | Confirmation |
|---|---|---|---|---|---|
| R01 | 1 | User reports "pain" on an exercise (joint, stabbing) and selects a body area. | Immediately swap the exercise for the next alternative from the same slot's rotation pool. No progression for that slot for 14 days. Show a notice. On a second report for the same body area within 14 days: pause the slot and show a clear doctor/physio notice. | – | – |
| R02 | 2 | 3 planned sessions missed in a row OR 5 to 13 days without a session. | Next 7 days: sets × 0.8 (round down, minimum 2 for main/sec), weights unchanged, no progression this week. | CB02 | – |
| R03 | 2 | 14 to 27 days without a session. | Comeback week: one set fewer per exercise, weights −10 % (bodyweight: one stage back), target RIR 3. Then the normal block continues. | CB04 | – |
| R04 | 2 | 28 days or longer without a session. | Reset the block to week 1, weights −20 % or one stage back, offer an onboarding check ("Has anything changed about your time, equipment or goals?"). | CB05 | – |
| R05 | 9 | Last break was ≥ 5 days and the first session after it is complete. | Show a text snippet. | CB06 | – |
| R06 | 3 | Current block week is the deload week (Beginner week 8, Intermediate week 5). | Sets × 0.5 (round up, min. 1), same weights, target RIR 4, no progression this week. | SG06 | – |
| R07 | 4 | At the same weight, reps on an exercise fall by ≥ 20 % across 2 consecutive sessions OR at least 2 exercises in one session drop at the same time. | Next 3 sessions: one set fewer per exercise, no progression. Show a note about sleep and food. | SG03 | – |
| R08 | 5 | 3 or more exercises stagnate in the same week (no increase in reps or weight for 3 sessions). | No exercise swaps. Instead show a note on sleep/nutrition/stress and unlock module 15. Suppress rule R09 this week. | SG02 | – |
| R09 | 5 | One exercise has not progressed for 3 consecutive sessions (neither reps nor weight/stage). | Suggestion: swap the exercise for the next alternative from the slot's rotation pool (with confirmation). For bodyweight exercises use an intermediate step instead: 2 sec pause at the hardest point. | SG01, SG05 | yes |
| R10 | 6 | All sets of an exercise reached the top of the rep range (profile gym or home gym, heaviest dumbbell not yet reached). | Next session: increase weight (lower-body main lift +2.5–5 kg, upper body +1–2.5 kg, isolation smallest available increment), reps back to the bottom of the range. | – | – |
| R11 | 6 | All sets of a staged exercise reached the top of the rep range and a higher stage exists. | Next session: one stage up, reps back to the bottom of the range. | – | – |
| R12 | 6 | Top of the rep range reached AND heaviest dumbbell or final stage reached. | Unlock intensity techniques in this order: 1) tempo 3-1-1, 2) additionally a 2 sec pause at the hardest point, 3) increase the rep range by 5 (cap 30). | SG04 | – |
| R13 | 6 | First session with a staged exercise: the first set is below the bottom of the range (too hard) or more than 5 reps above the top (too easy). | Automatically correct the stage by 1 down or up and briefly inform the user. | – | – |
| R14 | 6 | User reports "too easy" on the same exercise in 2 consecutive sessions (estimated RIR ≥ 4). | Next session: one increment up in weight or stage +1, even if the top of the rep range has not been reached. | – | – |
| R15 | 4 | User reports "too hard" on the same exercise in 2 consecutive sessions or fails to reach the bottom of the rep range. | Weight −5 to −10 % or one stage back, show a technique note. | DH05 | – |
| R16 | 8 | The same weekday was missed in 3 of the last 4 weeks. | Suggestion: make this weekday a permanent rest day and move the session to another day. The order of the day templates stays the same. | – | yes |
| R17 | 7 | The estimated duration of a session exceeds the time budget in the profile. | 1) Build antagonist supersets (press + pull, quads + hamstrings), 2) if still too long: drop exercises with role "acc" from the back, core exercise last. Exercises with role "main" and "sec" always stay. | – | – |
| R18 | 9 | Streak reaches 3, 7, 14, 30, 40, 66 or 100 days. | Show the matching milestone snippet, automatically suggest a Cookie Jar entry. | ST01, ST02, ST03, ST04, ST05, ST06, ST07 | – |
| R19 | 6 | Streak = 14 days AND at least half of the exercises progressed in the last 14 days AND no pain reports in that period. | Offer (with confirmation): +1 set on the first exercise of each session for the rest of the block, or – after at least one completed block – a switch to level "Intermediate". | – | yes |
| R20 | 9 | Mental task not completed on 3 consecutive days (only if the mental module is enabled). | Show a text snippet and suggest the mini version of the task for the next day (max. 5 minutes). | DH02 | – |
| R21 | 9 | Fewer than half of the week's planned sessions completed. | Show the week-end snippet, and the restart snippet at the start of the week. | DH03, DH07 | – |
| R22 | 9 | Middle of the week (day 4 of the weekly pattern) and at least 2 sessions still open. | Show a text snippet. | DH01 | – |
| R23 | 9 | App not opened for 5 days (only if notifications are allowed). | Send one reminder, then stay quiet for 14 days. | DH04 | – |
| R24 | 9 | Fewer than half of the planned sets logged, but the session was ended. | The session counts as completed (streak stays), no progression for the exercises that were not logged. | DH06 | – |
| R25 | 8 | No weights or reps have been entered for 14 days. | Show a notice: without logs, automatic progression cannot work. | – | – |
| R26 | 2 | The 40-day challenge is running and the unlocked day was not completed by the end of the calendar day. | Soft mode (default): streak back to 0, the day stays open and is made up. Hardcore mode (only if activated beforehand): the challenge restarts at day 1. | CB01, CB07 | – |
| R27 | 3 | Day 40 of the challenge completed. | Award the "40 Days Unbroken" badge, suggest a Cookie Jar entry, offer the transition into the regular 4-day plan (weights and stages carry over), re-ask level and training days. | ST05 | – |
| R28 | 9 | Every week at the weekend, as soon as at least one week of data exists. | Build the weekly report: key figures + exactly one text snippet by priority (safety > comeback > stagnation > slump > milestone). | SG07 | – |