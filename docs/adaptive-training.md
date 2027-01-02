# Adaptive training and nutrition

Reviewed 27 October 2026. This is Cat Power's implementation, not a programme authored or endorsed by the named coaches. No proprietary course materials were accessed.

## Public material consulted

- [Fabrício Pacholok](https://fabriciopacholok.com.br/): execution, recovery, recording loads and planned progression. The public page distinguishes progression from frequently replacing a programme.
- [Hany Rambod / Evogen](https://www.evogennutrition.com/blogs/news/rest-period-timing): rest during heavy work and execution. [Increasing weight](https://www.evogennutrition.com/blogs/news/increase-the-weight) discusses repetition ranges and sufficient rest.
- [Chris Aceto, bylined article](https://www.muscleandfitness.com/nutrition/gain-mass/eat-yourself-huge-2/): reviewing the response to food intake over weeks. We use that general feedback principle, not its aggressive meal changes or claims about carbohydrate timing.
- [Milos Sarcev's JYM demonstration](https://jymsupplementscience.com/blogs/articles/pounding-chest-with-milos-sarcev-giant-sets): different equipment and angles for the chest. This app uses controlled variant blocks, not the demonstrated competitive giant-set routine or supplement protocol.
- [Matt Jansen, first-person article](https://www.projectad.me/blogs/news/matt-jansen-s-pre-contest-training-program-during-the-final-phase-of-prep): warm-up and context-dependent effort. Its contest-preparation failure/forced-repetition scheme is not used.
- [Júlio Balestrin public beginner-training series](https://www.youtube.com/playlist?list=PLx6UfnuK_tlah9Vxgr3RduwmOhzZ8jloB): located from indexed programme metadata. A verifiable transcript was unavailable; no numerical rule is attributed to its videos.
- [Ricardo Pannain / Team Pannain](https://teampannain.com/): public description of combined training and nutrition services. The public page does not disclose the individual prescription; no specific set/repetition rule is attributed to him.
- [Rubens Gomes / Overall Team](https://overallteam.com.br/): public description of periodic training and diet reviews. Private worksheets were not consulted.
- [Kassiano et al., 2022 systematic review](https://pubmed.ncbi.nlm.nih.gov/35438660/): systematic variation may be useful; excessive random changes can compromise adaptation.
- [Iraki et al., 2019 nutrition review](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710/): protein, distribution of intake, energy balance and conservative adjustments according to experience. The existing gain-mass target of 2 g protein/kg lies within its 1.6–2.2 g/kg range.

## App-specific decisions

The four-session A/B/C/D sequence still follows completed, identified training. Generic imported strength sessions require classification; cardio does not advance strength rotation.

Updated 7 November 2026: Cat Power now selects exercise variants from elapsed plan weeks rather than waiting for four or six logged exposures. All slots rotate through their catalogue every plan week. The fifth week keeps the existing reduced-volume prescription. Rotation continues into the next cycle, using the existing illustrated catalogue and preserving each slot's muscle group. It is deterministic, not random, and variants recur. These are app scheduling defaults, not new claims of physiological benefit.

The Plan view previews the current and next four weeks without changing active drafts, history, start date or load logs. Today uses the current schedule. Empty legacy drafts adopt it on upgrade; drafts with entered sets keep all exercise identities. New drafts pin their plan week and manual substitutions. The separate Mary flavour retains its existing six/four-exposure blocks and comparable-plateau logic.

An active draft pins exercise identities, including across imports and reloads. Saved workouts retain actual variant IDs, sets, RIR and recovery. Manual substitution is refused when that slot already contains entered sets. Loads and comparisons remain specific to the same exercise ID and machine model; no conversion between equipment is inferred.

In Cat Power, the green signal requires two recent sessions on the identified equipment at the same load, every planned set at the upper target, and at least two reported repetitions in reserve. Unlabelled legacy logs are still visible. A technique or pain report overrides a progression signal. The Mary flavour retains its previous coach. Failure is not a reason to increase load. A six-week gap produces a lower initial suggestion. A tired-day check-in reduces proposed volume and initial load while preserving entered rows; a pain check-in suppresses load suggestions and shows stop/evaluation guidance. Calendar-based fifth-week reduced effort is retained as a baseline, with its status explained as a proposal.

The progress view compares recorded first working sets within the same variant. It groups logged sets by the slot's principal focus. It does not infer hypertrophy or muscle mass from scale weight, heart rate or lifted tonnage.

Food targets continue to use the stored profile and explicit goal. A trend review needs six distinct dated weights spanning at least 14 days, plus measurements in both recent weeks. Applying a 150 kcal change requires the user to report approximate adherence, is limited to once per 14 days, and is bounded to an accumulated ±600 kcal adjustment. The exact thresholds are app defaults. Watch calories are not automatically added to the target. Suggestions are recalculated locally when the user opens the relevant view or saves data; there is no remote monitoring service.

## Verification

`npm test`, `npm run build`, `npx cap sync android`, `git diff --check`. Regression fixtures cover weekly schedules for all A/B/C/D slots, cycle rollover, fifth-week rotation and displayed volume, future preview isolation, empty-draft upgrades, entered-draft protection, manual substitutions across reloads, all scheduled photographs, separate load history, legacy exposure blocks and comparable plateau signals, draft preservation, RIR/recovery save/reload/edit, pain/failure behavior, nutrition data requirements, adherence, repeat-adjustment cooldown, bounds, and both existing workout/watch workflows. Health Connect responses are mocked; no physical phone or watch is available here.

## Editions reviewed 14 November 2026

The APK includes dated editions for 14 and 21 November, reusing existing illustrated variant IDs. A0 incline machine press, A2 pulldown and B3 seated leg curl remain reference movements in both editions. A1 changes from high leverage row to seated cable row, B0 from close-stance leg press to Smith squat, and C0 from decline machine press to incline machine press. Existing slot sets, rep ranges and rest apply, including fifth-week reduced volume. These dates select content independently of the personal cycle start. Future previews advance the content date by the selected number of weeks. Entered drafts retain all identities. Empty drafts adopt the edition. Append later editions in chronological order, retain earlier dates and IDs, and avoid duplicate catalogue entries. Photographs are reused from the shipped catalogue. The existing compact three-day plan retains its own rotation.

## Editions reviewed 21 November 2026

Verified the existing 21 November edition and appended 28 November once. The next edition selects A1 converging machine row, B0 bilateral leg press and C0 flat machine chest press from the existing illustrated catalogue. It retains A0, A2 and B3 references, slot prescriptions and the current recovery/deload rules. The Plan summary now derives its latest prepared date from the edition list. Tests cover all three dates, the 27/28 November boundary, next-week preview isolation and reference retention.

## Editions reviewed 5 December 2026

Added 5 December and 12 December once, reusing photographed catalogue IDs. The current edition uses chest-supported row, close-stance leg press and incline chest press. The next uses high leverage row, bilateral leg press and decline chest press. A0, A2 and B3 remain reference exercises. Slot sets, repetitions, rest, reduced-volume rules, entered drafts and historical IDs are retained. Regression checks cover both editions, date boundaries, next-week previews and unchanged reference movements.

## Editions reviewed 12 December 2026

Verified the existing 12 December edition without replacing it. Appended 19 December once: A1 converging machine row (4×8–10, 120 s), B0 Smith squat (4×8–12, 150 s), C0 flat machine chest press (3×10–12, 120 s). Reuses the existing real photographs and PT-PT cues; no catalogue variants were duplicated. A0, A2 and B3 references, A/B/C/D sequence, history, entered drafts and recovery/deload rules remain unchanged. Regression checks cover both dates, prescriptions, the 18/19 December boundary, next-week preview isolation, reference retention and catalogue ID uniqueness.

## Editions reviewed 26 December 2026

Appended the missing 26 December and 2 January editions once. 26 December selects seated cable row, unilateral leg press and neutral-grip dumbbell press; 2 January selects chest-supported row, bilateral leg press and incline machine chest press. Existing real photographs, PT-PT cues, slot prescriptions (A1 4×8–10/120 s, B0 4×8–12/150 s, C0 3×10–12/120 s), reference exercises and recovery/deload rules are retained. No catalogue IDs or previous editions were replaced. Tests cover both editions, year-boundary activation, future preview isolation, references, prescriptions, photographs and entered drafts, alongside the existing history/sequence regressions.

## Editions reviewed 2 January 2027

Verified and retained 2 January; appended 9 January once. Next week's A1 seated cable row (4×8–10, 120 s), B0 Smith squat (4×8–12, 150 s) and C0 decline machine press (3×10–12, 120 s) reuse the photographed catalogue and PT-PT instructions. Reference movements A0/A2/B3, sequence, history, entered drafts and recovery/deload rules remain intact. Extended the existing edition checks for prescriptions, references, photographs, date boundaries and read-only next-week previews.
