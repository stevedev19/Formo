import { describe, expect, it } from "vitest";
import { CUES, cueFor } from "./cues";

describe("cueFor", () => {
  it.each(Object.entries(CUES))("maps %j to its cue", (message, cue) => {
    expect(cueFor(message)).toBe(cue);
  });

  it("includes the required example cues", () => {
    expect(cueFor("Go a little lower.")).toBe("Sit back as if reaching for a chair, then go a little deeper.");
    expect(cueFor("Keep your knees aligned.")).toBe("Point your knees in the same direction as your toes.");
    expect(cueFor("Keep your hips in line with your shoulders.")).toBe("Keep your body in one straight line, like a plank.");
    expect(cueFor("Keep your elbows still.")).toBe("Keep your elbows close to your sides and move only your forearms.");
    expect(cueFor("Step back so your legs are visible.")).toBe("Step back so your whole body fits in the frame.");
    expect(cueFor("Good rep.")).toBe("Nice, that's a good rep.");
  });

  it("returns null for null", () => {
    expect(cueFor(null)).toBeNull();
  });

  it("falls back to the original message when no cue exists", () => {
    expect(cueFor("Brand new engine message.")).toBe("Brand new engine message.");
  });
});
