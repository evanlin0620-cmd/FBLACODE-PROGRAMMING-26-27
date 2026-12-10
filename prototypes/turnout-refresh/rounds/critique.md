# Turnout mark: critique log

Each round: what the last one got wrong, the change, and what is still wrong. Name kept: Turnout.

## Round 0 (a, b, c in the folder above)
- A Open arms: tied to the name, a "t" at 16px. But arms thinner than the stem and curled tips read as cactus or trident; drops the tally.
- B Common ground: reads as a crop or focus icon; mud at 16px. Out.
- C Good turn: two checks leave a sliver, blob at 16px, category cliché. Out.
- Verdict: A won by default, not on merit.

## Round 1 (r1-*)
- Smile t: equal strokes fixed the weight; still a cactus. Small gain.
- Person t: a head turns the t into someone cheering, someone who turned out. Big gain. Risk: generic cheering icon, lumpy joint.
- Tally t: reads as a hashtag. Out (the tally stays in the product as slot marks and the hours tally).

## Round 2 (r2-*)
- Cheer: clean joint, joyful, but no crossbar, so it reads "Y" more than "t".
- Embrace: trident / ψ. Out.
- Hand up: the right idea (you raise your hand to volunteer, and the level arm is a real crossbar) but the head sat beside the raised arm: falling backwards.

## Round 3 (r3-*)
- Left hand: the arm cuts across the head. Out.
- Right hand: reads as a person and as a t at once; the raised hand points forward. Arm nearly touches the head.
- Compact: shorter arm, head nudged left, clean gap. Best so far; sat low and left of centre; head fused with the hand at 16px.

## Round 4 (r4-*): current lead, "Raise a hand"
- Moved to its optical centre. A separate small drawing for 20px and under (heavier strokes, shorter arm, wider gap), the same trick the current tally uses.
- Still wrong, for the next round:
  1. The t's foot also reads as a bent leg, so the figure can look like it is kneeling or sliding. Either shorten the foot to a flat serif (more t) or lean into it (stepping up).
  2. Beside the wordmark it looks lighter than the tally: an open shape needs drawing about 10% larger in the lockup.
  3. Strokes are not outlined yet. Outline to filled paths and re-run svg_audit before any production use.
  4. The lockup test fell back to a serif (Geist did not load in the test page), so the wordmark pairing is unchecked.
  5. It trades the tally's link to counting (certificate, hours tally) for warmth. That is the user's call.
- Idea worth trying: on sign-in the hand raises once (the welcome moment), with reduced motion showing it raised.

## Round 5 (r5-*): the foot that read as a leg
- Short foot: still a bent leg, now kneeling. Not fixed.
- No foot: ambiguity gone; one gesture, a hand up saying "here", which is what turning out means. Cleanest at 16px. Costs: less of a "t"; the name link moves from the letter to the meaning. **New lead.**
- Step up: reads as a kick. Out.
- Round 4 (with the foot) stays as the more letter-like alternative.

## Round 6 (r6-*): production-shaped
- Strokes outlined to filled shapes (rounded rects and a circle); a small drawing for 20px and under; both centred, svg_audit 100/100.
- Lockup tested with Geist actually loading (lockup.html, lockup-r6.png): at 1.1x the figure's strokes match Geist 500 beside "Turnout".
- Still wrong:
  1. Not distinctive enough: a figure with one arm up is a stock icon (Material "emoji_people" is close to this exact drawing). Biggest open risk.
  2. The 26px sidebar mark was not scaled 1.1x like the big lockup, so it still sits lighter than the tally there.

## Round 7 (r7-here-cut): borrow the tally's cut for distinctiveness
- A channel frees the raised arm from the body, echoing the tally's cut-out fifth stroke. Ties old and new, and no stock icon has it.
- Still wrong:
  1. The channel slices the body's corner, leaving a notch that reads as a break, not a design choice. Next: stop the arm short with a parallel-sided gap against a squared body end, so the arm floats cleanly.
  2. I drew the cut at 45 degrees; the tally's channel is 30 degrees. Try 30 to make the echo exact (the gesture then lowers toward a wave).
  3. Off-centre right by 5px after the change; re-centre.
  4. The cut disappears at 32px and below (the small drawing has none). Decide if the small drawing should carry it.
