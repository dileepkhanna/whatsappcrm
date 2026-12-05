// shapeDashboard is pure; the DB module is mocked so the test never opens a MySQL connection.
jest.mock("../../../database/dbpromise.js", () => ({ query: jest.fn() }));

const { shapeDashboard } = require("./stats.js");

describe("shapeDashboard", () => {
  test("aggregates lead and call counts", () => {
    const d = shapeDashboard(
      [
        { status: "queued", n: 3 },
        { status: "retry", n: 2 },
        { status: "calling", n: 1 },
        { status: "failed", n: 1 },
      ],
      { total: 8, completed: 5, answered: 4, interested: 2, failed_calls: 2, minutes: "7" },
    );
    expect(d.queued).toBe(5);
    expect(d.calling).toBe(1);
    expect(d.failed).toBe(3);
    expect(d.answered_rate).toBe(50);
    expect(d.interested).toBe(2);
    expect(d.minutes_used).toBe(7);
  });

  test("handles no data", () => {
    const d = shapeDashboard([], undefined);
    expect(d.answered_rate).toBe(0);
    expect(d.queued).toBe(0);
  });
});
