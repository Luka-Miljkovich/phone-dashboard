package local.dashboard;

import java.time.ZonedDateTime;

/** The next ring is always on a workday, and never in the past. */
class AlarmTest {
    static void check(String now, int minutes, String want) {
        String got = Alarm.next(ZonedDateTime.parse(now + ":00+01:00[Europe/Berlin]"), minutes).toLocalDateTime().toString();
        if (!got.equals(want)) throw new AssertionError(now + ": wanted " + want + ", got " + got);
    }

    public static void main(String[] args) {
        check("2026-12-22T14:30", 420, "2026-12-23T07:00"); // Tuesday
        check("2026-12-23T06:59", 420, "2026-12-23T07:00");
        check("2026-12-23T07:00", 420, "2026-12-24T07:00"); // while it rings
        check("2026-12-25T06:00", 420, "2026-12-25T07:00"); // Friday morning
        check("2026-12-25T07:00", 420, "2026-12-28T07:00"); // Friday to Monday
        check("2026-12-26T06:00", 420, "2026-12-28T07:00"); // Saturday
        check("2026-12-27T23:00", 420, "2026-12-28T07:00"); // Sunday
        check("2027-03-26T08:00", 420, "2027-03-29T07:00"); // clocks change that Sunday
        System.out.println("ok");
    }
}
