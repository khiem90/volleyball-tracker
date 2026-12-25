import { describe, expect, it } from "vitest";
import { latestResults } from "@/lib/console";
import { contrastRatio } from "@/lib/contrast";
import { homeTable } from "@/lib/home";
import { padOf, setupPad, shelves } from "@/lib/pads";
import { resultNews } from "@/lib/resultNews";
import { INK, monogram, printedColor, TEAM_COLORS } from "@/lib/teamColors";
import { looksFinished, standingLine } from "@/lib/scoring";
import type { Match, PersistentTeam } from "@/types/game";
import { OWNER, playable, started, win, type World } from "../engine/helpers";

const quickMatch = (changes: Partial<Match> = {}): Match => ({
  id: "quick",
  ownerId: OWNER,
  tournamentId: null,
  homeTeamId: "t1",
  awayTeamId: "t2",
  homeScore: 3,
  awayScore: 2,
  status: "in_progress",
  round: 1,
  position: 1,
  createdAt: 1,
  ...changes,
});

const rosterOf = (world: World): PersistentTeam[] =>
  world.tournament.entries.map(
    (entry) => ({ id: entry.teamId, name: entry.name, color: entry.color }) as PersistentTeam,
  );

const table = (world: World, extra: Match[] = []) =>
  homeTable([world.tournament], [...world.matches, ...extra], rosterOf(world), OWNER);

describe("what Home opens on", () => {
  it("is nothing when there is nothing to score", () => {
    expect(homeTable([], [], [], OWNER)).toBeNull();
  });

  it("is the live tournament's match, with the court beside it and the queue", () => {
    const world = started("win2out", 6, { courts: 2 });
    const home = table(world);
    expect(home?.tournament?.id).toBe(world.tournament.id);
    expect(home?.others).toHaveLength(1);
    expect(home?.queue.map((team) => team.name)).toEqual(["Team t5", "Team t6"]);
  });

  it("keeps the tournament when an old quick match was left open", () => {
    expect(table(started("win2out", 4), [quickMatch()])?.tournament).not.toBeNull();
  });

  it("is a quick match opened after the tournament last moved", () => {
    const later = quickMatch({ createdAt: Number.MAX_SAFE_INTEGER });
    expect(table(started("win2out", 4), [later])?.main.match.id).toBe("quick");
  });
});

describe("a tournament's pad", () => {
  it("says who is next, and how far it has got", () => {
    const world = started("round_robin", 4);
    const pad = padOf(world.tournament, world.matches, rosterOf(world));
    expect(pad.facts).toBe("Round Robin, 4 teams, 0 of 6 played");
    expect(pad.now).toMatch(/^Next: Team t\d v Team t\d$/);
    expect(pad.match?.line.homeScore).toBeNull();
    expect(pad.colors).toHaveLength(4);
  });

  it("names the winner once it is over", () => {
    const { tournament } = started("round_robin", 3);
    const over = { ...tournament, status: "completed" as const, winnerId: "t2" };
    const pad = padOf(over, [], []);
    expect(pad.champion?.name).toBe("Team t2");
    expect(pad.now).toBe("Team t2 won");
  });

  it("says what a setup still needs, one thing at a time", () => {
    const teams = [{ name: "Aces" }, { name: "Blockers" }, { name: "Chasers" }];
    expect(setupPad({ name: "", format: null }, []).now).toBe("Pick a format");
    expect(setupPad({ name: "", format: "round_robin" }, teams.slice(0, 2)).now).toBe("Needs 1 more team");
    expect(setupPad({ name: " ", format: "round_robin" }, teams).now).toBe("Give it a name");
    expect(setupPad({ name: "Tuesday", format: "round_robin" }, teams).now).toBe("Ready to start");
  });

  it("stands on the shelf of its status", () => {
    const { tournament } = started("round_robin", 3);
    const on = (status: "live" | "draft" | "completed") => ({ ...tournament, id: status, status });
    const { live, drafts, completed } = shelves([on("draft"), on("completed"), on("live")], [], []);
    expect([live, drafts, completed].map((pads) => pads.map((pad) => pad.id))).toEqual([
      ["live"],
      ["draft"],
      ["completed"],
    ]);
  });
});

describe("the news of a result", () => {
  it("names who plays on that court next, and crowns the second win in a row", () => {
    const first = started("win2out", 4);
    const opening = playable(first)[0];
    const second = win(first, opening.id, "t1");
    expect(resultNews(first.tournament, second.tournament, opening.court, "t1")).toEqual({
      champion: false,
      next: "Team t1 v Team t3",
    });
    const next = playable(second)[0];
    const third = win(second, next.id, "t1");
    const news = resultNews(second.tournament, third.tournament, next.court, "t1");
    expect(news.champion).toBe(true);
    expect(news.next).not.toContain("Team t1 ");
  });

  it("has nobody next outside a rotation", () => {
    const { tournament } = started("round_robin", 3);
    expect(resultNews(tournament, tournament, undefined, "t1")).toEqual({ champion: false, next: null });
  });
});

describe("the latest results", () => {
  it("are the last ones played, newest first, without forfeits", () => {
    const world = started("round_robin", 4);
    const [a, b, c] = world.matches.map((match, i) => ({
      ...match,
      status: "completed" as const,
      completedAt: i + 1,
      winnerId: match.homeTeamId,
    }));
    const rows = [a, b, { ...c, forfeitedBy: c.awayTeamId }].map((match) => ({ match, label: "" }));
    expect(latestResults(rows).map((row) => row.match.id)).toEqual([b.id, a.id]);
    expect(latestResults(rows, 1)).toHaveLength(1);
  });
});

describe("the standing of a match", () => {
  const names = { home: "Aces", away: "Blockers" };

  it("is one line in words", () => {
    expect(standingLine({ home: 0, away: 0 }, names)).toBe("No points yet");
    expect(standingLine({ home: 11, away: 11 }, names)).toBe("Level at 11");
    expect(standingLine({ home: 4, away: 9 }, names)).toBe("Blockers lead by 5");
    expect(standingLine({ home: 21, away: 18 }, names)).toBe("Aces lead by 3. Game over?");
    expect(standingLine({ home: 25, away: 24 }, names)).toBe("Aces lead by 1");
    expect(standingLine({ home: 25, away: 18 }, names)).toBe("Aces have won it");
  });

  it("looks finished at 21 with two clear", () => {
    expect(looksFinished({ home: 21, away: 19 })).toBe(true);
    expect(looksFinished({ home: 21, away: 20 })).toBe(false);
    expect(looksFinished({ home: 15, away: 11 })).toBe(false);
  });
});

describe("a team's mark", () => {
  it("has two letters", () => {
    expect(monogram("Six Pack")).toBe("SP");
    expect(monogram("Kiss My Ace")).toBe("KM");
    expect(monogram("  riptide ")).toBe("RI");
    expect(monogram("A")).toBe("A");
    expect(monogram(" ")).toBe("?");
  });

  it("is readable on every color of the palette", () => {
    for (const color of TEAM_COLORS) {
      const printed = printedColor(color);
      const best = Math.max(contrastRatio(printed, INK), contrastRatio(printed, "#ffffff"));
      expect(best, color).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("leaves a color that already reads alone", () => {
    expect(printedColor("#eab308")).toBe("#eab308");
    expect(printedColor("teal")).toBe("teal");
  });
});
