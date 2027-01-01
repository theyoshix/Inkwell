# How small Lunaris is built

For whoever changes her: what makes her pictures, what plays them, and what to
watch out for. She comes from Nocturne, whose `docs/lunaris.md` this page is
based on. What's different there (boots, umbrella, dancing, sitting on other
windows) is left out, and what Inkwell does its own way is described as it is here.

**Settings → Companion → Small Lunaris** (off by default, only for companions
who look like her) has her sitting somewhere in the window in her pajamas, with
her feet dangling.

Her original drawings aren't in the repo, so the script that cuts them only runs
where those are (`art/Lunaris Pixel`). What it makes is in the repo.

## The parts

| File | What it is |
|---|---|
| `scripts/lunaris/pajamas.py` | Cuts her drawings into parts and packs them. Its top says exactly what it takes |
| `scripts/lunaris/sitting.py`, `sitting.json` | Cuts a sitting pose into tail, legs, body and head. Nocturne's, copied as it is; `pajamas.py` runs it |
| `scripts/lunaris/dots.py` | Turns any drawing on green into 200 by 200 dots. Nocturne's, copied as it is |
| `src/assets/brand/lunaris-pajamas.webp` | All her parts in one picture, without the empty space around them |
| `src/features/smallLunaris/pajamas.json` | For each part where it is in there and where it goes: `[x, y, wide, high, left, top]` |
| `src/assets/brand/lunaris-faces.webp` | Sixteen faces that go with everything but lying down and stretching |
| `src/features/smallLunaris/look.ts` | What she does: no drawing, so it can be tested |
| `src/features/smallLunaris/place.ts` | Where she sits, and whether she fits lying down |
| `src/features/smallLunaris/SmallLunaris.tsx` | Draws her, and tells her what happens: mouse, keys, goal, the companion thinking |

`live` in `look.ts` moves her along (a step closer to a pose, a change of socks
begun or done). `look` then says which parts to draw, from the back to the front,
and `rest` when to ask again.

## Numbers

- A drawing is 200 by 200 dots, and she sits on row 147 of it. The parts are
  counted from column 8 and row 4, so there it's row 143. The canvas is 184 by 194.
- `pose` is how far she is on the way: 4 is hugging her knees, −4 kneeling, 0 sitting.
- In the parts of a `Look`, `=` in front means it stays put when she's drawn
  higher, and `@6` means 6 dots lower.
- `head` 0 to 3 are in the pajamas' picture, and from 4 on it's `lunaris-faces`, in its order.
- Each dot is a whole number of screen pixels (`dotOf`), 1.34 px or as near as
  that gets. Anything else is blurry with Windows scaling.

## When she does what

| | |
|---|---|
| All the time | Sways, blinks, flicks an ear, kicks now and then. Slower while the writer types |
| Clicked | Hugs her knees, or lets her feet dangle again. Clicks in a row go from happy to a pout |
| Something's needed behind her feet | Kneels while the mouse is there or the keyboard's in it (the chat's box, say), and half a second longer |
| Right-clicked | Paw socks, bare feet, or either by the day. She changes one sock at a time, and keeps them in a pile beside her |
| Carried | Surprised, and a pout after 4.5 seconds. Put down: smug |
| A paragraph's done | Pleased |
| The companion thinks | Hums |
| The day's word goal | Kicks both feet with starry eyes |
| Every 4 to 8 minutes | A stretch, but not while the writer types |
| 2 minutes of nothing | Stretches, yawns, lies down and dreams. Where that doesn't fit she sleeps with her knees up. After 10 minutes she's still |
| The writer's back | Drowsy, rubs an eye, stretches |

A mouse that moves by less than 5 px doesn't count as somebody being there:
one that trembles on the desk would keep her awake.

**Her usual place** is the line above the word count, which gets as tall as her
legs. Dragged somewhere else she stays there, kept from the nearer side and the
bottom. Put back on that line, she's home again. Only her body takes clicks, and
petting her leaves the cursor in the chapter. Focus mode hides her.

**Quiet:** a new picture is drawn only when something changed, and nothing runs
while the window's hidden or she's deep asleep. When the system asks for less
motion, she only changes her face and, all at once, her pose and socks (unless
"animate anyway" is on).

## The exact method

This is how all of small Lunaris was made, in Nocturne and here. **Don't improve
it.** Every other way of reading her pictures that was tried came out worse.

1. **Upscale.** A picture under 4096 pixels is made 4096 with nearest neighbor,
   never anything smooth
2. **Read the dots.** She's 200 by 200 of them. For each one, take the middle,
   from .3 to .7 of its width and height, and the median of that. The edges are
   where a JPG mixes colors. Never leave out rows, average, or work out a
   different number of dots
3. **Cut.** Green is `g > 90`, `g > 1.3 r` and `g > 1.3 b`. A dot is there or it
   isn't, never half. What's left has its green lowered to the larger of red and blue
4. **Match the colors** to a finished picture of hers. Her sock pile takes the
   nearest color from the socks on her feet
5. **Splice.** Only what's really different is taken from a new picture. The rest
   comes from a finished one, dot for dot, or she flickers
6. **Cut into parts** and pack them into one lossless `.webp`
7. **Animate** by moving whole dots, or with a picture per step
8. **Enlarge** by whole numbers with nearest neighbor only

The drawings in `Pajamas/Frames` and `Pajamas-Barefoot/Frames` are finished:
they've been through 1 to 5, so the script only cuts them.

## Adding something

**A new pose:** put its 200 px cutout next to the others in both `Frames`
folders, and add it in `pajamas.py`. Then add when it shows in `look.ts`. A test
plays everything she does, and fails if a part is missing or never used.

**Something she does** from beginning to end: a list of steps, like `SOCKS_OFF`
or `STRETCH` in `look.ts`. Take whatever hasn't changed from parts she already has.

**An outfit:** the same poses in new clothes. Check everything under "What went
wrong before", and her tail above all.

## Her tail while she sleeps

**It needs extra attention in every new outfit.** The drawings of her lying down
have no tail. It's drawn over her from `lunaris-nap.webp` (copied from Nocturne),
and where it starts there only suits her skirt: the same spot on pants is the
back of her thigh. Look at it enlarged, in all nine tail positions, asleep and
yawning, and ask where it seems to grow from. It should be her lower back, at the
waistband, and never her thigh or her belly.

What works is in `pajamas.py`: 22 dots right and 9 up from where it is in
`lunaris-nap`, so it comes over her hip from behind, right where her pants begin.

- It starts two dots above her outline with a dark edge. The rest of its root is
  left out, because that's behind her.
- Whatever it lies on is drawn before it, her shirt's hem too. That's why she's
  two parts when she lies down: `lies`, then the tail, then `sleeps` or `drowsy`.
- Hiding it behind her altogether doesn't work: then it seems to come from her belly.

## What went wrong before

- **Flicker:** anything a model redraws is slightly off. Only take what's really different.
- **Socks that flickered on bare feet:** a drawing loop that had been replaced
  went on when its picture finished loading. Hence `over` in `SmallLunaris.tsx`.
- **Pale dots at bare feet:** leftovers of the socks along the edge. Look at her feet enlarged,
  on a dark color.
- **Her tail** moves by itself. If it's still in a picture as well, there are two.
- **Hair in her stretches:** the ends of it swing with her tail while she sits. With
  her arms up those hang in the air, so there it's `only tail`.
- **Pink pads stay behind** when a sock leaves her hand: they're nearly the color of her skin.
- **Dark on dark:** her hair and tail are nearly the same color, so cutting by
  color takes pieces of the wrong one. Boxes are safer.
- **Blurry at 150%:** a dot has to be whole screen pixels, not whole CSS pixels.

## Trying it

- `python scripts/lunaris/pajamas.py look.png` also writes a sheet with
  everything put together. Look at it enlarged. It needs Pillow and NumPy
- `npx vitest run src/features/smallLunaris`
- Watch her once on the word count's line **and** dragged elsewhere, in both
  kinds of feet, and with and without "animate anyway"
