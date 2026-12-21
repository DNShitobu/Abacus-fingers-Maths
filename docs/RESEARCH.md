# Finger abacus apps: market research

Date: 2026-12-21. Method: web searches only. Google Play and App Store pages could not be opened directly, so the details below come from search summaries and store mirror sites. Ratings conflict between sources. Check each app's live store page before you rely on a number.

## What exists today

| App | Platform | What it does | Cost | Notes |
|---|---|---|---|---|
| [Abacus Mental Math Learning / Abacus Kids](https://apps.apple.com/us/app/id6749298785) (Vedaavi) | Android, iOS | Soroban-style levels 1 to 8, 30,000+ practice problems, game zone, parent progress tracking, ages 4 to 14 ([Product Hunt](https://www.producthunt.com/products/abacus-kids-mental-math)) | Free with in-app purchases. iOS lifetime tier listed at INR 4,999 | One tracker shows about 230K installs and 3.69 stars ([AppGoblin](https://appgoblin.info/apps/com.abacus.puzzle)). Another shows no ratings. |
| [Abacus Lesson](https://apps.apple.com/us/app/abacus-lesson/id1596053232) (Hirokuma.App) | iOS | Step-by-step lessons. Later update added finger technique instructions | Free, unlock-all about USD 5.99 | A Japanese reviewer said moving beads on a screen is hard and does not build finger feel. |
| [Amavit Abacus](https://play.google.com/store/apps/details?id=com.amavit.app) | Android | Small and Big Friends rules, anzan, flashcards, flash tests | Not checked | Built around a teacher platform. |
| [Simple Abacus Speed Practice](https://chrome-stats.com/d/com.rainbowcreators.abacuspeed) | Android | Speed drills for UCMAS-style competitions. Offline, reviews wrong answers | Not checked | Practice tool, not a teacher. |
| [Soroban: Abacus and Mental Math](https://www.appbrain.com/app/soroban-abacus-mental-math/jp.sicorp.abacusga) | Android | Video lessons, supervised by a Japanese soroban dojo | Free | About 1,000+ installs. |
| [Mental Abacus](https://apps.apple.com/app/id489127101) (Hamster Force) | iOS | Tutorial and step-by-step calculator | About USD 9.99 | Does not clearly teach finger moves. |
| [Practice2Master Abacus](https://www.aph.org/product/practice2master-abacus/) (APH) | Android, iOS | Hand and finger movement patterns for students with visual impairment | Free | Shows accessibility is a real need. |
| [Abacus Finger Maths](https://apkcombo.com/abacus-finger-maths/com.sniffygames.abacusfingermaths/) | Android | Claims finger method for + - x / | Unknown | Third-party listing shows 0+ installs. |
| [Arabic finger mental math app](https://apps.apple.com/app/id6452755453) | iOS | Free, video then practice | Free | One rating of 1.0 stars. |

## What works

- Levels with clear steps and large practice sets (Abacus Kids).
- Short lessons followed by practice (Soroban, Abacus Lesson).
- Parent progress reports (Abacus Kids).
- Offline practice and a "review my wrong answers" list (Simple Abacus Speed Practice).
- Accessibility focus (Practice2Master).

## Gaps

1. **Finger method is rare.** Almost every app is a bead abacus on a screen. Finger abacus is a side feature or a tiny app. A reviewer of the leading finger-technique app said on-screen beads do not build finger feel.
2. **No realistic, diverse hands.** A 2025 study of 70 best-selling preschool apps found human characters are overwhelmingly white ([SUNY](https://researchconnect.suny.edu/en/publications/representation-in-best-selling-preschool-storybook-apps-in-the-un/)). Black children in a 2023 study had few ways to make avatars that look like them ([ACM Interactions](https://interactions.acm.org/archive/view/september-october-2023/designing-black-children-in-video-games)). A child's request led one app to add skin color choices ([Romper](https://www.romper.com/life/first-grader-educational-app-add-racially-diverse-avatar-styles)). No abacus app with African skin tones turned up.
3. **Africa is not served.** Data cost is the main barrier. Low-end phones are common but data is not ([ICTworks](https://www.ictworks.org/design-mobile-test-prep-tool-south-africa/)). Offline, phone-to-phone sharing works well ([Ustad Mobile](https://solve.mit.edu/solutions/43688)). A free offline maths app exists for Grade 1 in South Africa ([Nubian Smarts](https://disrupt-africa.com/2020/05/why-nubian-smarts-is-rolling-out-educational-games-in-sas-townships/)), but no abacus app built for this setting turned up.
4. **Paywalls.** The best content sits behind in-app purchases or lifetime fees.
5. **Passive learning.** Apps show a move, then the child taps. Nothing checks that the child made the finger shape.
6. **Weak access for non-readers and low literacy.** Little spoken guidance in plain English.

## What the research says

- A 3-year trial with 204 children found mental abacus training improved arithmetic. The benefit did not extend to children with weak spatial and working memory ([BPS digest](https://www.bps.org.uk/research-digest/teaching-children-ancient-mental-abacus-technique-boosted-their-maths-abilities)). So the app needs gentle pacing and an easy mode.
- Children who count on fingers at ages 4 to 6.5 had better addition at age 7 ([APA, 2025](https://www.apa.org/news/press/releases/2025/11/finger-counting-higher-math-skills.html)). Finger counting training helped kindergarteners ([PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11693818/)). The authors caution that strategies may work best when children discover them. None of this tests our exact method.

## Our plan to fill the gaps

1. **Finger-first lessons.** Realistic 3D hands that show each number, with the channel's lessons in order.
2. **Skin tone choice.** Six African-based tones, chosen on first launch and changeable any time.
3. **Fully offline and free.** No account, no ads, no data needed after install. Share the app phone to phone.
4. **Your Turn practice.** Tap-to-show first. Camera check later as an optional feature that runs on the phone and never uploads.
5. **Spoken lessons and captions.** English first. High contrast, left and right hand option.
6. **Local progress.** Stars and a "wrong answers" review list. Parent or teacher view on the same phone.

## Open risks

- Camera hand tracking may be slow on low-end phones. It must stay optional.
- No tracker has been tested across skin tones. Test before we ship it.
- Evidence for the finger-abacus method specifically is thin.
