# PRD: Desk dashboard on an old phone

| | |
| --- | --- |
| **Status** | Version 1 is built and running on one phone |
| **Last updated** | 22 December 2026 |
| **Device** | Samsung Galaxy A54, Android 16, landscape, always plugged in |
| **Users** | One: me |

This was written after version 1 was built. It records what the product is for, what it has to do and what is still unproven. The targets are proposals. Nothing has been measured yet.

## Problem

A few small things matter all day: the time, the weather before leaving for the office, how much of my Claude limit is left. Each one normally means picking up a phone or switching windows, which interrupts whatever I'm doing. In the morning, a normal alarm can be switched off without getting up.

I also had an old phone lying around that still worked.

## Goals

1. **Answer the everyday questions at a glance.** Time, weather, next alarm and Claude usage are readable without touching anything.
2. **Get me out of bed on workdays.** The alarm only stops after real movement.
3. **Teach me some Spanish in passing.** New vocabulary shows up without opening an app.
4. **Be nice enough to keep on the desk.** It should have some character, not look like a monitoring screen.
5. **Run for months without attention.** No daily upkeep, and no damage to the screen.

## Non-goals

- **An app for other people.** It's made for one phone and one Mac. Supporting other devices would multiply the work without helping the goal.
- **Notifications, messages or email.** They would turn a calm display into another source of interruptions.
- **A full Spanish course.** No lessons or grading. It's exposure, not study.
- **Fitness tracking.** The camera counts five arm raises to stop the alarm and does nothing else.
- **Cloud accounts or sync.** Everything runs on the phone and the Mac, which keeps it private and simple.

## User stories

**At the desk**
- As someone working at a desk, I want to see the time, weather and Claude usage at a glance so that I don't have to stop what I'm doing.
- As someone who commutes to an office, I want the next 12 hours of weather with the chance of rain so that I know what to wear and take.
- As a heavy Claude user, I want a clear warning close to a limit so that I can plan the rest of my work.
- As a Spanish learner, I want a new word or phrase to appear regularly so that I pick up vocabulary without setting time aside.

**In bed**
- As someone who has to get up on workdays, I want to have to move to stop the alarm so that I'm actually awake.
- As someone with the screen near the bed, I want it almost dark at night so that it doesn't disturb me.
- As someone building a habit, I want to see my streak so that I have a reason to keep it going.

**When something breaks**
- As a user whose camera has failed or can't see me, I want another way to stop the alarm so that it can't ring forever.
- As a user whose Mac is off, I want to see that the usage numbers are old so that I don't trust them by mistake.

## Requirements

### P0: must have

**Glanceable display**
- [x] The clock, date, weather, next alarm, Spanish word and Claude usage fit on one screen without scrolling
- [x] Weather shows the current conditions and four time blocks with temperature and chance of rain
- [x] If weather can't be loaded for an hour, the screen says so and doesn't show old numbers
- [x] If the Mac can't be reached, the panel says "Mac offline" and shows when the numbers were last updated

**Workday alarm**
- [x] Given an alarm is set, when it's Monday to Friday at that time, then it rings
- [x] Given it's Saturday or Sunday, then it doesn't ring
- [x] Given it's ringing, when the camera has seen five full raises of both arms, then it stops
- [x] Standing still, raising one arm or holding both arms up doesn't count as five raises
- [x] Given the camera doesn't work, then a stop button appears
- [x] Given three minutes pass without a counted raise, then a stop button appears, until the next raise
- [ ] Confirmed with a real morning alarm since the redesign
- [ ] Confirmed after the phone restarts

**Privacy**
- [x] Camera video is processed on the phone, and is never stored or sent
- [x] The location is rounded to about 1 km before it's sent to the weather service
- [x] No passwords, keys or personal data in the public code

**Screen protection**
- [x] The whole picture drifts by one small step a minute
- [x] The picture is dimmer from 20:00 and dimmer again from 23:00
- [x] From midnight until the morning alarm, the screen is black except for a faint clock. Without an alarm that morning, this ends at 06:00
- [x] A tap during those hours shows everything for a minute

### P1: nice to have, included in version 1

**Ajk, the pixel Rottweiler**
- [x] He behaves according to the real weather: he plays in the sun, visits a snowman in the snow and stays in his house in the rain
- [x] He runs over and barks at each new Spanish word during the day. It's silent, only animation
- [x] He growls at the usage panel when a limit reaches 90%, but only when the reading is current
- [x] He sleeps in his house from 20:00, and nothing wakes him before 06:00
- [x] He cheers for every arm raise while the alarm rings

**Spanish**
- [x] A new entry every 20 minutes from a list of 3,000 words, verbs and phrases, with no repeat until all have been shown
- [x] Every entry fits on the screen
- [ ] List checked by a native speaker

**Streak**
- [x] Counts workdays in a row on which the alarm was stopped by moving
- [x] Weekends and using the stop button don't end it. A missed workday does

### P2: later, not planned in detail

- **Days off:** skip public holidays and vacation days without ending the streak
- **Spanish review:** bring back earlier words on purpose, so they stick
- **Seasonal touches:** for example a Santa hat for Ajk in December

## Success metrics

| Metric | Target | Stretch | How to check |
| --- | --- | --- | --- |
| **First weeks** | | | |
| Workday alarms that ring on time | 100% over 4 weeks | Same over 3 months | Note every miss |
| Alarms stopped by moving, not by the stop button | 90% | 100% | Note each use of the button |
| Longest streak | 10 workdays | 20 workdays | Shown on the screen |
| Fixes needed by hand, such as a restart | At most 1 a week | None in a month | Note each one |
| **After three months** | | | |
| Still on the desk and switched on | Yes | Yes | Look at the desk |
| Spanish entries I know, from 50 picked at random | 25 | 35 | Self-test, once now and once after three months |
| Visible burn-in | None | None | Look at a plain grey picture at full brightness |

The alarm is the one that can't fail. If it misses even once, fixing that comes before any new feature.

## Risks

| Risk | Impact | What's in place |
| --- | --- | --- |
| The alarm doesn't ring | Late for work | It uses Android's own alarm clock function. **Keep a backup alarm until it has proven itself** |
| Bad light stops the camera from counting | The alarm can't be stopped by moving | The alarm screen is bright and lights up the room, and a stop button appears after three minutes without a raise. Not yet tested in a fully dark room |
| Burn-in, because the screen is always on | Permanent marks | Drift, dimming and black hours. This lowers the risk but doesn't remove it |
| Always being plugged in wears out the battery | The battery ages or swells | Nothing yet, see open questions |
| The way Claude usage is read changes | The usage panel stops working | The rest of the dashboard keeps working |

## Open questions

| Question | Who | Blocking? |
| --- | --- | --- |
| Does the alarm ring and count properly on a real, dark morning? | Me, by testing | **Yes**, before dropping the backup alarm |
| Does everything come back by itself after a restart or a power cut? | Engineering | **Yes**, for the same reason |
| Should charging be limited to protect the battery? | Engineering | No |
| Should holidays be skipped automatically or by hand? | Product | No |
| Is 20 minutes the right pace for new words? | Me, after a few weeks | No |

## Phases

There's no deadline.

1. **Version 1, done:** everything marked as done above.
2. **Prove it, next four weeks:** real alarms with a backup, a restart test, a check of the battery and screen. No new features unless something is broken.
3. **Version 2, only if version 1 holds up:** days off first, because a missed holiday ends the streak unfairly. Then Spanish review.
