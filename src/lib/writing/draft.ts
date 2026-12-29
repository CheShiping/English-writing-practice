import { splitTemplateLine } from "./index";
import type { GenreData, TemplateLine } from "./types";

export interface DraftBlank {
    /** stable id */
    key: string;
    /** Chinese hint from the template, e.g. 活动名称 */
    hint: string;
    /** the exact text the model essay used in this slot */
    answer: string;
    /** options (answer + distractors), shuffled */
    options: string[];
}

export interface DraftLine {
    paraIndex: number;
    lineIndex: number;
    role: string;
    label: string;
    runs: ({ type: "text"; value: string } | { type: "blank"; index: number })[];
    blanks: DraftBlank[];
}

export interface Draft {
    templateId: string;
    essayParagraphs: TemplateLine[];
    lines: DraftLine[];
}

/** Length-preserving normalisation for alignment: collapse whitespace and unify quotes, keep case. */
const norm = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

/** Case-insensitive search of `needle` in `hay` at or after `from`; tolerates small wording differences by trying shorter anchors. */
function findAnchor(hay: string, needle: string, from: number, side: "left" | "right"): number {
    if (!needle) return side === "left" ? from : hay.length;
    const H = hay.toLowerCase();
    // Underscore placeholders are stripped because the essay replaces them with real content.
    const cleaned = needle.replace(/_+/g, " ").replace(/[（(][^）)]*[）)]/g, "").replace(/\s+/g, " ").trim();
    const probes: string[] = [];
    for (const len of [cleaned.length, 18, 12, 8]) {
        if (!len) continue;
        probes.push(side === "left" ? cleaned.slice(-len) : cleaned.slice(0, len));
    }
    for (const probe of Array.from(new Set(probes))) {
        const p = probe.toLowerCase();
        let at = H.indexOf(p, from);
        // A short anchor that is a bare preposition ("in", "at") must start on a word boundary,
        // or it matches inside words such as "Mount**a**in".
        const letters = probe.replace(/[^a-z]/gi, "");
        while (at >= 0 && letters.length <= 3 && !startsOnWordBoundary(H, at)) {
            at = H.indexOf(p, at + 1);
        }
        if (at >= 0) return side === "left" ? at + p.length : at;
    }
    return -1;
}

function startsOnWordBoundary(s: string, at: number): boolean {
    return at === 0 || /[^a-z0-9]/i.test(s[at - 1]);
}

/**
 * Align one template line with one model-essay line.
 * The template's fixed text is identical (modulo spacing and small edits) to the essay's wording around each
 * slot, so each blank's answer is the essay text sitting between the preceding and following fixed anchors.
 */
export function alignLine(templateEn: string, essayEn: string): string[] | null {
    const segs = splitTemplateLine(templateEn);
    if (!segs.some((s) => s.type === "blank")) return null;

    const hay = norm(essayEn);
    const answers: string[] = [];
    let cursor = 0;

    for (let i = 0; i < segs.length; i += 1) {
        const s = segs[i];
        if (s.type !== "blank") continue;

        // Left anchor: the fixed text right before this blank. Right anchor: the fixed text after the run of blanks.
        const left = i > 0 && segs[i - 1].type === "text" ? norm(segs[i - 1].value) : "";
        const start = findAnchor(hay, left, cursor, "left");
        if (start < 0) return null;

        let j = i + 1;
        while (j < segs.length && segs[j].type === "blank") j += 1;
        const right = j < segs.length ? norm(segs[j].value) : "";
        let rightStart = j < segs.length ? findAnchor(hay, right, start, "right") : hay.length;
        let folded = 0;

        // The essay may merge two slots into one phrase ("at ___（时间）in ___（地点）" written as
        // "at 8:00 a.m. at the foot of Green Mountain"), so the connector after this slot never appears.
        // Try the anchors of the following slots; each one skipped is a folded slot. Length is guarded
        // later by usableAnswers(), so a bad merge is rejected rather than shown.
        while (rightStart < 0) {
            let k = j + 1;
            while (k < segs.length && segs[k].type === "blank") k += 1;
            if (k >= segs.length) {
                // A bare salutation ("Dear Tom,") must not be mistaken for a body
                // line that starts with a blank; other paragraphs may still fold
                // (a trailing "." after a letter is not a word boundary).
                if (/^(Dear|Hi|Hello|To:)\b/i.test(hay) && hay.length < 40) return null;
                rightStart = hay.length;
                folded = segs.length - j;
                break;
            }
            folded += 1;
            j = k;
            rightStart = findAnchor(hay, norm(segs[k].value), start, "right");
        }
        if (rightStart < 0) return null;

        const span = clean(hay.slice(start, rightStart));
        // Back-to-back blanks with no text between them (rare) collapse into one visible slot.
        answers.push(span, ...Array.from({ length: j - i - 1 + folded }, () => ""));
        cursor = rightStart;
        i = j - 1;
    }
    // When the essay merged two slots into one phrase (e.g. "at ___（时间）in ___（地点）" written as
    // "at 8:00 a.m. at the foot of Green Mountain"), the trailing empty slot is folded into the previous one.
    return foldEmpty(answers);
}

function foldEmpty(answers: string[]): string[] {
    const out: string[] = [];
    for (const a of answers) {
        if (a.trim()) {
            out.push(a);
        } else if (out.length) {
            // keep the previous answer; the empty slot simply disappears
            continue;
        } else {
            return answers;
        }
    }
    return out;
}

/** A blank is usable as a multiple-choice slot only if it is a reasonably short, non-empty phrase/clause. */
export const MAX_ANSWER_LEN = 120;

export function usableAnswers(answers: string[]): boolean {
    return (
        answers.length > 0 &&
        answers.every((a) => a.trim().length > 0 && a.length <= MAX_ANSWER_LEN)
    );
}

function clean(s: string): string {
    // strip leading connectors/punctuation and a trailing sentence end that belongs to the template
    return s.trim().replace(/^[-–—:,\s]+|[-–—:,]+$/g, "").replace(/[.!?]+$/g, "").trim();
}

/**
 * Build a guided-drafting exercise. Every template slot becomes a multiple-choice blank whose correct
 * option is the model essay's own wording for that slot; distractors are other slots' answers from the
 * same essay and from other model essays, so every option is real English from the handouts.
 */
export function buildDraft(
    genre: GenreData,
    templateId: string,
    allGenres: GenreData[],
    promptId?: string,
): Draft | null {
    const tpl = genre.templates.find((t) => t.id === templateId) ?? genre.templates[0];
    // Several exercises can share one handout template: when a promptId is given,
    // align that exercise's own essay instead of the first essay bound to the template.
    const essay = promptId
        ? genre.essays.find((e) => e.promptId === promptId && e.templateId === tpl.id)
            ?? genre.essays.find((e) => e.promptId === promptId)
        : genre.essays.find((e) => e.templateId === tpl.id);
    if (!essay) return null;

    // Distractor pool: aligned answers from every other (template, essay) pair.
    const pool = new Set<string>();
    for (const g of allGenres) {
        for (const e of g.essays) {
            if (g.meta.id === genre.meta.id && e.promptId === essay.promptId) continue;
            for (const t of g.templates) {
                if (t.id !== e.templateId) continue;
                t.paragraphs.forEach((p) => {
                    p.lines.forEach((l) => {
                        for (const ep of e.paragraphs) {
                            const a = alignLine(l.en, ep.en);
                            if (a && usableAnswers(a)) a.forEach((x) => x && pool.add(x));
                        }
                    });
                });
            }
        }
    }

    const lines: DraftLine[] = [];
    let n = 0;

    tpl.paragraphs.forEach((p, pi) => {
        p.lines.forEach((l, li) => {
            // find the essay paragraph that aligns with this template line, with usable slot answers
            let hit: { para: TemplateLine; answers: string[] } | null = null;
            for (const ep of essay.paragraphs) {
                const a = alignLine(l.en, ep.en);
                if (a && usableAnswers(a)) {
                    hit = { para: ep, answers: a };
                    break;
                }
            }
            if (!hit) return;

            const segs = splitTemplateLine(l.en);
            const runs: DraftLine["runs"] = [];
            const blanks: DraftBlank[] = [];
            let text = "";
            let bi = 0;
            let cut = false;

            segs.forEach((s) => {
                if (cut) return;
                if (s.type === "text") {
                    text += s.value;
                    return;
                }
                // Answers already exhausted: this slot was folded into the previous one, so the template
                // connector that follows (" in ") is dropped as well and the line ends after the last slot.
                if (bi >= hit!.answers.length) {
                    text = "";
                    cut = true;
                    return;
                }
                if (text) {
                    runs.push({ type: "text", value: text });
                    text = "";
                }
                const answer = hit!.answers[bi];
                bi += 1;
                blanks.push({
                    key: `${genre.meta.id}:${tpl.id}:${pi}:${li}:${n}`,
                    hint: s.hint ?? "",
                    answer,
                    options: pickOptions(answer, [...pool], n),
                });
                n += 1;
                runs.push({ type: "blank", index: blanks.length - 1 });
            });
            if (text) runs.push({ type: "text", value: text });
            lines.push({ paraIndex: pi, lineIndex: li, role: p.role, label: p.label, runs, blanks });
        });
    });

    if (!lines.length) return null;
    return { templateId: tpl.id, essayParagraphs: essay.paragraphs, lines };
}

function pickOptions(answer: string, pool: string[], seed: number): string[] {
    const a = norm(answer).toLowerCase();
    const aWords = new Set(a.match(/[a-z]{3,}/g) ?? []);
    const aLen = a.length;
    // Prefer distractors of a similar length (0.5x–2x) so options read as interchangeable phrases.
    const scored = pool
        .map((c) => {
            const cn = norm(c).toLowerCase();
            const wb = cn.match(/[a-z]{3,}/g) ?? [];
            const common = wb.filter((w) => aWords.has(w)).length;
            const overlap = wb.length ? common / wb.length : 0;
            const ratio = aLen ? cn.length / aLen : 1;
            const lenScore = ratio >= 0.5 && ratio <= 2 ? 0 : 1;
            return { c, cn, overlap, lenScore };
        })
        .filter((x) => x.cn !== a && x.overlap <= 0.5)
        .sort((p, q) => p.lenScore - q.lenScore);
    const distractors: string[] = [];
    const start = (seed * 7919) % Math.max(scored.length, 1);
    for (let k = 0; k < scored.length && distractors.length < 3; k += 1) {
        const x = scored[(start + k) % scored.length];
        if (distractors.some((d) => norm(d).toLowerCase() === x.cn)) continue;
        distractors.push(x.c);
    }
    const options = [answer, ...distractors];
    // deterministic rotate so the answer is not always first
    const r = seed % options.length;
    return [...options.slice(r), ...options.slice(0, r)];
}
