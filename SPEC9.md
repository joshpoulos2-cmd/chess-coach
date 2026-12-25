# Chess Coach, version 9: simple on the surface
The user says the app is "mildly confusing" and wants it set up like chess.com's iPhone app. The cause: every tab is a menu of features. The rule from now on: **each tab shows one obvious thing to do, with one big green button. Everything else is one tap further away.** Nothing is removed. Layout and behaviour may follow chess.com; artwork, portraits, names and words are ours.

## Tabs
Home, Puzzles, Learn, Play, More. ("Today" becomes Home, "You" becomes More. Old addresses keep working.)

## Learn: one trail
The whole course is a single winding trail of tiles, bottom to top, like the Puzzles tab, in teal so the two tabs differ. The learner never chooses between tracks.
- **Top**: the coach (our knight badge) with one short bubble saying what the next lesson teaches (`can`).
- **Trail**: every unit of every track plus the units of the learner's chosen openings, in one order. Icons show the kind. Passed tiles are lit, the next one glows with a "Next" flag, later ones are dim. A quiet divider with the section name between sections. Tap a tile: its sheet, as now, including testing out.
- **Bottom, fixed**: the section name, then a list button and a wide green **Next lesson** button.
- **List button** opens a sheet with four big rows: Next lesson, Play the coach, Learn an opening, Lesson library. The library page holds everything else, grouped plainly: Paths by subject, Lessons and courses, Endgames to play out, Model games, Checkmate patterns, Glossary, Openings, My studies, Search.
- **Order** (`src/core/course.ts`, pure, tested): sections by level; within a level alternate the subjects so no two sections of one track follow each other while another is left, starting with tactics, then endgames, middlegame, calculation, attack and defence, strategy; opening units are woven in, two after every section. Start point: the first unpassed unit at the learner's level; units below their level count as optional, not as undone work, and can be opened at any time. The order must stay the same from day to day, and progress already made in any track counts.
- The daily plan's lesson step is this same next unit. There is one "next lesson" everywhere.

## Home: a short list
No roadmap card, no figures, no weekly banner at the top. A greeting line with the streak flame, then at most five cards, each a small board picture on the left, a bold title and one short line on the right:
1. Next lesson ("Knight forks")
2. Puzzles ("987, solve 8 today")
3. Play ("Ravi, 1000")
4. Review your last game, only if there is one not reviewed; or Resume your game, which then comes first
5. Reviews due, only if there are any; otherwise the daily puzzle
Today's plan is shown by a tick on each card that is done and "2 of 3 done today" under the greeting. One fixed green button at the bottom starts the first undone thing and says what it is: "Start: 8 puzzles". When all is done it says "Play a game".
The roadmap, weekly report, backup reminder and new imported games move to More; a due backup shows as a dot on the More tab, never as a banner on Home.

## Puzzles
Trail, Solve puzzles, and the four small modes stay. The list sheet has three groups with headings: Practise a pattern, Your puzzles (history, custom sets, stats), Trainers.

## More
Name and ratings at the top with one chart. Then plain groups of rows: My games (library, import, insights), Progress (roadmap, weekly report, milestones), Training tools (trainers, board editor, analysis), App (settings, backup, about). No duplicates of rows that live elsewhere.

## Words
Every title says what happens when you tap it. No unexplained terms: "Repertoire" is "My openings", "Accuracy" has an info tap, "Unrated" says "does not change your Elo". The first visit to each tab shows one sentence from the coach that can be closed and never returns.

## Check
A stranger must be able to say within three seconds, on each tab, what the green button does. At most seven tappable things on the first screen of a tab, not counting the tab bar and trail tiles.
