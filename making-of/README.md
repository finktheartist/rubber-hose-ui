# How the art was made

The characters in Rubber Hose UI are painted layers with limbs drawn in code. This is how a control goes from an idea to a character whose arm reaches the right place. Every prompt is in [prompts.md](prompts.md).

## 1. Three directions, one picked

The set started as three concept sheets of the same twelve controls, in the same look, differing in who does the acting.

| | direction | what happened to it |
|---|---|---|
| ![](concept/alive.webp) | **Everything is alive.** Each control is its own character. | Built. Objects coming alive is what this style has that nothing else does. |
| ![](concept/mascot.webp) | **One mascot.** Plain controls, and one fellow operates them all. | Not built. The mascot came out too close to an existing character. |
| ![](concept/kit.webp) | **Kit only.** No faces; the cartoon is in how the controls react. | Not built. Closest to a reskin of an ordinary kit. |

The "alive" sheet then became the style reference for every layer that followed, which is what keeps one line and one palette across forty layers generated separately.

## 2. Bodies only

Each character was generated as a body and a face with nothing attached: "NO arms, NO legs, NO hands and NO feet", on a transparent background, no shadow and no motion lines. Most were asked for twice in one image, resting and reacting, so the two drawings match.

![The button's sheet: at rest and squashed](concept/sheet-button.webp)

Anything that would later have code going into it was asked for empty and visible: the toaster's slot with no bread, the trombone with two open tube stubs and no slide, the thermometer's tube with no liquid, the checkbox's front left blank.

`tools/art.sh` turns a sheet into layers. A sheet with two drawings is split by finding its two biggest solid shapes, so nothing depends on where the model put them. Each layer is trimmed to its pixels and scaled to about two and a half times the size it is drawn at.

## 3. Measuring, then limbs

With a layer cut, a grid was laid over it to read off, as fractions of the layer: where the arms and legs attach, and where the openings are. Those numbers are the constants at the top of each component file.

The limbs are code (`hose()` in `core.js`): one thick ink line from a point inside the body to a point inside a glove's cuff or a shoe's opening, bent so that it arrives pointing along the hand. Being code, an arm can be 20 pixels long or 200, which is what lets the trombone's hand follow the slide to the end.

## 4. Four gloves

The first glove sheet had an open hand and a fist. The fist had no thumb you could read, and both were drawn from the back, so every hand in the set looked like the wrong hand.

![The gloves: the first fist, then fist, knuckle, glove and palm](concept/gloves.webp)

There are now four: an open hand from the inside and from the back, and a fist from the front and from the back. Each is drawn fingers up with its thumb on the right, and `hand()` mirrors the layer so it is the correct left or right hand for where it is. Which view a pose shows is a decision per pose: palms on the button's and the toaster's open hands, backs of the fists on the checkbox's hips.

## 5. Joins

Most of the work was joins, found by looking at each piece at four times its size.

- **Limbs start inside the body** and the body is drawn over them. The toaster's right arm first started at his lever, outside the body, and looked detached.
- **Where a hand is in front of the body,** the arm is drawn first, then the body, then the hand. The trombone's arm comes out from behind his cheek, so the horn is drawn, then the arm, then the cheek and mouthpiece again on top of it.
- **Legs go into shoes.** The shoe is drawn first and the leg over it, cut off along the front edge of the shoe's opening.
- **The slide comes out of the horn.** Its two tubes start inside the dark of the two openings and are a little narrower than them, so the rims show.
- **Toast comes out of the slot.** The slice is drawn in front of the toaster and cut off at the front edge of the slot.

## 6. The extra drawings

The button got a third drawing later, generated from his own sheet as the reference: the same dome, black-eyed and bandaged, for the three seconds after he is pressed.

![The button, dazed](concept/button-dazed.webp)

The title card was generated twice. The first had a generic parade. The second was given the first card and eight of the character sheets as references and asked to keep the lettering and replace the parade.

| first | final |
|---|---|
| ![](concept/title-v1.webp) | ![](concept/title.webp) |
