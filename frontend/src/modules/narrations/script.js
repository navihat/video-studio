// A script is one segment per non-empty line. In multi-voice mode a line may start
// with "Tên: lời thoại"; lines without a name belong to NARRATOR.
export const NARRATOR = "";

const LABELLED = /^([^:：]{1,30})[:：]\s*(.+)$/;

export function parseScript(text, multi) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = multi && line.match(LABELLED);
      return m ? { speaker: m[1].trim(), text: m[2].trim() } : { speaker: NARRATOR, text: line };
    });
}

export const speakersOf = (segments) => [...new Set(segments.map((s) => s.speaker))];
