package app.kotsukotsu;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

public final class RecurrenceTest {

  public static void main(String[] arguments) throws Exception {
    var cases = Files.readAllLines(Paths.get("tests/recurrence.csv"));
    for (String scenario : cases.subList(1, cases.size())) {
      String[] fields = scenario.split(",", -1);
      Set<Integer> weekdays = new HashSet<>();
      if (!fields[4].isEmpty()) for (String weekday : fields[4].split(" "))
        weekdays.add(Integer.parseInt(weekday));
      boolean actual = Recurrence.occurs(
        fields[0],
        LocalDate.parse(fields[1]),
        fields[2],
        Integer.parseInt(fields[3]),
        weekdays,
        LocalDate.parse(fields[5])
      );
      if (actual != Boolean.parseBoolean(fields[6])) throw new AssertionError(scenario);
    }
    System.out.println("Passed " + (cases.size() - 1) + " Android recurrence cases.");
  }
}
