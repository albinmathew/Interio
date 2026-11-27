# Interio user guide

Interio turns a floor-plan PDF into a furnished 3D home you can walk through. A project moves through four steps: import the plan, check it in **Plan** mode, furnish it in **Design** mode, and look around in **Walk** mode. Everything is saved in your browser as you work.

The same guide is available inside the app: open a project and press the **Help** button in the header.

## Import a floor plan

Start from **Upload a floor plan** on the dashboard, or drop a PDF anywhere on the dashboard or the import page.

- **What works best.** A PDF exported from CAD by a builder or an architect. Its line work carries walls, doors and windows, and Interio reads them directly.
- **Scans and photos.** A PDF that is only a picture has no walls to read. Interio says so and offers **Trace it yourself**: the page is placed under the editor and you draw the walls over it.
- **Several pages.** When a PDF has more than one page, a strip of page thumbnails appears above the preview. Pick the page with the floor plan and it is read again from scratch.
- **Size limit.** PDFs up to 50 MB. For a larger drawing set, save the floor-plan page as its own PDF first.

### The review screen

After reading the file, Interio shows what it found before anything is created.

- **Detected plan.** The plan drawn over your drawing. Switch between **Overlay**, **Drawing** and **Plan** to compare them.
- **Low confidence.** Walls and openings the import is unsure about are drawn in amber with a dashed outline. The legend under the preview shows how many there are.
- **Summary.** Room, door and window counts, and the list of rooms with their sizes.
- **Scale.** The scale in use and where it came from. Type your own `1 : n` and press **Apply** if a known dimension looks wrong; **Automatic** goes back to the estimate.
- **Things to check.** Anything that needs a second look. Entries marked **Show** are clickable: the preview zooms to the rooms, walls or openings they refer to and outlines them. Click again, or **Show the whole plan**, to zoom back out.
- **Layers.** How each CAD layer was used. If walls are missing, find the layer that holds them and set it to **Walls**; the plan is rebuilt immediately.

### The assistant

Interio can ask an AI assistant to read room names, labelled sizes and door tags from a picture of the page. It is optional.

- **Switched on:** rooms arrive with the names printed on the drawing.
- **Switched off:** the import uses the line work only. Walls, doors and windows are still read, but room names and types are guesses that you can rename in Plan mode. Nothing leaves your computer.

To switch it on, copy `.env.example` to `.env` in the Interio folder and choose one of:

- **An Anthropic API key:** set `ANTHROPIC_API_KEY` to your key.
- **Your Claude Code login:** set `INTERIO_AI_PROVIDER=claude-code`. This needs no key, but Claude Code must be installed and signed in on the same computer, and each import counts against your Claude plan's usage.

Then restart `pnpm dev` and upload the plan again. With the assistant on, a picture of the page is sent to Anthropic.

### After the review

Press **Create project** and choose what happens next:

- **Furnish it for me** puts a suggested layout in every room and opens Design mode. One undo takes all of it back.
- **Review the plan first** opens Plan mode over your drawing, so you can fix walls, doors and room names before furnishing.

**Trace it yourself** (under the button, or in its place when no rooms were found) starts from an empty plan with your drawing underneath.

### When a file cannot be read

| Message | What to do |
|---|---|
| Not a PDF | Save the plan as a PDF from the program that opens it. |
| Password-protected | Open it with its password, then Print and Save as PDF to get an unlocked copy. |
| Damaged | Download it again, or ask for a fresh export. |
| Too large | Save just the floor-plan page as its own PDF. |

## Edit the plan

Plan mode is a 2D editor. Walls meet at shared corners, and a closed loop of walls becomes a room.

- **Draw walls.** Pick **Wall** and click corner after corner. Type a length and press Enter for an exact wall. Close the loop to finish; Esc or a double-click ends an open chain.
- **Doors and windows.** Pick **Door**, **Sliding door**, **Window** or **Passage**, hover a wall, and click. A door swings to the side the pointer is on.
- **Select and move.** With **Select**, click a wall, corner, opening or room. Drag corners, walls and openings to move them. The panel on the right shows exact sizes you can type.
- **Rooms.** Click inside a room to rename it, set its type, and choose its floor and wall finish.
- **Trace a drawing.** If the project came from a PDF, the drawing sits under the plan. Corners of the drawing attract the pointer, so a trace lands exactly on it. The controls at the bottom left hide the drawing or change its opacity.
- **Set the scale.** Pick **Set scale**, click two points a known distance apart, and type the real distance. The plan and the drawing are resized together.
- **Plan checks.** A chip at the bottom right lists problems such as walls that do not close a room.

### Plan shortcuts

| Key | Action |
|---|---|
| `V` | Select / Move |
| `H` | Pan (or hold `Space` and drag) |
| `W` | Wall |
| `D` | Door |
| `S` | Sliding door |
| `N` | Window |
| `P` | Passage |
| `X` | Split wall |
| `M` | Measure |
| `C` | Set scale |
| `Shift` | Lock the wall angle to 0, 45 or 90 degrees |
| `Alt` | Turn snapping off |
| `3400` then `Enter` | Exact wall length while drawing |
| `Esc` | End a wall chain, or clear the selection |
| `Delete` | Delete the selection |
| Arrow keys | Nudge 10 mm (`Shift` 100 mm, `Alt` 1 mm) |
| `F`, `Shift+F` | Flip a door's hinge, flip its swing |
| `+`, `-`, `0` | Zoom in, zoom out, fit the plan |
| `?` | Show the shortcuts |
| `Cmd/Ctrl+Z`, `Shift+Cmd/Ctrl+Z` | Undo, redo |

## Furnish in 3D

Design mode shows the home as a dollhouse. Drag to orbit, scroll to zoom, and use the toolbar at the top to switch between **3D**, **Top** and **Showcase**, fit the home in view, or hide the walls that block the view.

- **Place furniture.** Pick an entry in the catalog on the left and click the floor, or drag the entry into a room. Furniture snaps to walls and turns to face the room; hold `Alt` to place it freely. Wall-mounted entries attach to the nearest wall at their mounting height.
- **Find things.** Search the catalog by name, or narrow it by category. Selecting a room narrows the catalog to what suits that room.
- **Move and turn.** Click an item to select it, then drag it. Use the panel on the right for exact rotation and elevation, to swap it for a similar entry, to duplicate it or to remove it.
- **Furnish a room for me.** Click a room's floor and press **Auto-furnish room** for a suggested layout. **Clear this room** removes its furniture.
- **Furnish the whole home.** Press **Furnish home** in the Design toolbar to furnish every room to the furnishing package (see below), or choose **Furnish it for me** after an import or on the sample home. **Clear furniture** removes everything after a confirmation.
- **Overlaps.** An item that overlaps a wall or another item is flagged in its panel.

### Design shortcuts

| Key | Action |
|---|---|
| `R`, `Shift+R` | Turn 15 degrees left, right (`Alt` for 90 degrees) |
| Arrow keys | Nudge 50 mm (`Shift` 10 mm) |
| `Cmd/Ctrl+D` | Duplicate |
| `Delete` | Remove |
| `Esc` | Cancel placing, or clear the selection |
| `Cmd/Ctrl+Z`, `Shift+Cmd/Ctrl+Z` | Undo, redo |

## Furnishing package

A furnishing package is a minimum list per room, like an interior designer's quotation. The default, **Essentials, 3 BHK**, asks for a TV unit with black glass shutters, a prayer unit, an L-shaped sofa and panelling behind the TV in the living room, a king bed with drawers, a ceiling-height wardrobe, Roman blinds and wallpaper behind the bed in the master bedroom, a six-seat table with a bench, a partition and planters in the dining area, and so on for every room.

- **Furnish home** lays out each room with the package's pieces first, adds every other line where it fits, and styles around them, as one undo step. Rooms that already have furniture are completed: only what their lines miss is added. The toast says how much was placed, for example "Furnished with Essentials, 3 BHK: 40 of 46 items placed".
- **Bedrooms** are furnished as the master, kids' or guest bedroom. Before furnishing, the largest bedroom becomes the master, then the kids' bedroom, then the guest bedroom. Change it in the room panel under **Bedroom for**, then press **Refurnish to match**. A "bedroom" under 6 m², such as a service room, is too small for a bed and a wardrobe: it takes no role and becomes a work space with a work-from-home desk (desk, office chair, laptop, monitor and keyboard, overhead cupboards above the desk, and a desk lamp where it fits). Give it a role in the room panel to furnish it as a bedroom instead.
- **Package** at the top right opens the checklist: every room's lines as written, with a tick, a count such as 4/6, or a warning that says why a line could not be placed. Brands and fittings (Hettich, Peps, Faber, soft-close) are listed as included. **Add** or **Retry** adds a missing line, **Apply missing for this room** adds all of a room's, and clicking a placed line shows the piece. **Copy checklist** copies the list as text with ticks.
- **Equivalent pieces count.** A kids' bedroom done as twin single beds with a basket unit between them and a study-and-storage wall meets the kids list: the beds count as the bed, the basket unit as both bedside tables, and the study wall as the wardrobe, writing table and bookshelf.
- **The shoe rack** goes by the entrance. When the foyer has no free wall, it goes on the nearest free wall of the living room, passage or work nook the foyer opens onto, after every room has its own pieces. If the rack with ledges does not fit, the package's plain shoe cabinet is used.
- **Curtains and blinds** go on every window and on sliding doors. A blind cannot hang across a door, so a sliding door in a room with blinds gets lined curtains. Next to a corner the curtain track shifts along the wall, and a panel may stack over the fixed glass, always leaving at least 900 mm to walk through. In Walk mode only the gathered panels block you.
- Choose **No package** in the panel to furnish with the plain layout and styling instead.

## Finishes

Every room has a floor finish, a wall finish and a ceiling colour. The 3D view and the walkthrough show them.

- In Design mode, click a room's floor or wall and open the **Finishes** tab. Pick a floor, wall or ceiling swatch; the room updates at once.
- **Apply to all rooms** and **Apply to all rooms of this type** copy the choice across the home. **Reset to default** restores the finish that suits the room type.
- In Plan mode, click inside a room and choose **Floor finish** and **Wall finish** in the panel on the right.
- Changing a room's type in Plan mode suggests a floor finish that suits it, such as tiles for a bathroom.
- The swatches are grouped (wood, stone and tile, paint, panelling and paper). The last swatch of each surface, with the pipette, picks any colour.
- **Designer finishes.** **Glossy cream vitrified tile** (800 mm polished tiles that mirror windows and lamps in the walkthrough) and **Matte beige stone tile** (600 mm) are under the floor's stone and tile. **Textured wall with grooves**, a warm mottled wall covering with a groove every 325 mm, is under panelling and paper and suits a whole room.

## Customise furniture and walls

- **Furniture.** Select an item and scroll to **Finishes** in its panel. Each part you can change (frame, upholstery, top, bedding) has a row of swatches of the materials that suit it; **More** opens every other material, the pipette picks any colour, and **Default** puts the part back. Every pick is one undo step.
- **Apply to all.** **Apply to all ... in this home** gives every item of the same kind these finishes, in one undo step.
- **One wall.** Click a wall, open the room's **Finishes** tab and press **Finish this wall only**, or `Alt`-click the wall to go straight there. Pick a finish or a colour for that face of the wall; **Use the room's finish** hands it back to the room. Outside faces of the home work the same way.
- **Murals.** The wall panel has a **Murals** section: **Spring meadow mural** paints one picture across the whole face, and **Meadow mural over beadboard** puts cream beadboard panelling with a cap rail up to 1.1 m and the mural above it. The picture is spread over that one face, not repeated, and doors and windows cut through it. **Cream beadboard** in **Panelling and paper** panels a whole wall.
- **Feature walls.** Two finishes belong on one face of a wall, so only the wall panel offers them. **Textured wall with black inlays** (panelling and paper) lays thin black metal strips of uneven lengths over the mottled finish, once across the whole wall: the layout is not repeated, runs on across in-line pieces of the same wall and stays the same each time you open the project. **Stone tile with mosaic band** (stone, tile and plaster) is a kitchen splash: sandy 600 x 300 mm tiles with a band of 100 mm squares in beige, taupe and grey from 1.1 to 1.5 m above the floor, between worktop and wall units. Doors and windows cut through both.
- **Your own image as a mural.** On the same panel press **Use my image as a mural** and choose a picture (JPEG, PNG or WebP). It covers the face, cropped to fit rather than stretched. Tick **Beadboard panelling below** first for panelling under it; the tick also switches the panelling on or off for a mural the wall already shows. The picture stays on your computer: it is saved with the project in this browser and travels in an exported project file. Nothing is uploaded.
- Older catalog models that have no parts to change show no Finishes section.

## Lighting and pictures

- **Lighting.** The Design toolbar switches between **Daylight**, **Warm evening** and **Night**. The choice is saved with the project and Walk mode follows it. Lamps and ceiling lights you place light their rooms in the evening and at night.
- **Outside the windows.** The button next to the lighting buttons steps through what the windows look out on in Walk mode: **Greenery** (trees and a garden, the default), **City** and **Open sky**. It is saved with the project, and the Walk view options list all three.
- **Picture.** The camera button in the Design toolbar saves a high-resolution picture of the current view without the panels.
- **Showcase.** The **Showcase** view in the Design toolbar looks down on the home at a steep angle at the best quality the device allows; its picture is saved three times the size of the view.

## Ask the assistant

In Design mode, press **Assistant** at the top right, type what you want changed in plain words and press `Enter` (`Shift+Enter` starts a new line). The examples under the introduction use the room names of your home; click one to put it in the box.

- **What it can change.** Furniture (add, remove, swap, furnish or clear a room), a room's name and what kind of room it is, floor, wall and ceiling finishes, and the lighting. For example: "add a sink to the utility", "make the service room a laundry room", "swap the sofa for a corner sofa", "warmer lighting".
- **What it cannot change.** Walls, doors and windows. Move those in Plan mode.
- **The answer.** Each answer lists what was asked of the plan, line by line, with a tick for what was done and a cross for what was not (no free space, for instance). An answer that changes nothing explains why.
- **Follow-ups.** The assistant sees the earlier requests of the conversation, so "make it bigger" or "undo that and use a sofa instead" work. **Clear** starts over. The conversation is kept until you close the page; it is not saved with the project.
- **Undo.** Everything one answer changes is a single undo step. **Undo** under the answer takes it back while it is still the latest edit; the header's undo works as always.
- **Save as variant.** Keeps the look an answer produced, named after the request, so you can compare it with others later.
- **Waiting.** An answer can take up to a minute. **Cancel** abandons the request and nothing is changed; so does leaving Design mode.

The assistant has to be switched on, in the same way as for imports (see **The assistant** under **Import a floor plan**): set `ANTHROPIC_API_KEY` or `INTERIO_AI_PROVIDER=claude-code` in `.env` and restart `pnpm dev`. While it is off the panel says so and everything else keeps working. With it on, a description of the home (room names, sizes, finishes and furniture) and your request are sent to Anthropic; no picture is sent.

## Variants

A variant is a saved look of the home: the furniture, the room names, types and finishes, and the lighting. The walls are shared by every variant. Press **Variants** at the top right of Design mode; the button shows how many you have.

- **Save.** Type a name (or keep "Variant 2", "Variant 3"...) and press **Save current look**. A small picture of the view is stored with it.
- **First layout.** The first time a home is furnished, with **Furnish home** or **Furnish it for me**, that look is saved as **First layout** by itself, so there is always something to go back to.
- **Compare.** The list shows the newest first, each with its picture, when it was saved, how many items it holds and the request that produced it. **Apply** makes the home look like that again. The variant that matches the home as it is now is marked **Current**.
- **Unsaved changes.** If the look on screen is not saved anywhere, applying another variant first offers **Save and switch**, **Switch without saving** or **Cancel**. Applying is one undo step either way.
- **Keep them tidy.** The pencil renames a variant, the arrows replace it with the current look, and the bin deletes it after a confirmation.
- **Saved with the project.** Variants travel in the exported `.interio` file. Undo and redo never remove a saved variant.

## Walk through

Walk mode puts you inside the home at eye height, starting just inside the entrance.

- **Move.** `W` `A` `S` `D` or the arrow keys. Hold `Shift` to go faster. `Q` and `E` turn.
- **Look.** Click the view to look around with the mouse; `Esc` releases the pointer. Without that, drag to look.
- **Click to move.** Turn on **Click to move** and click a point on the floor to walk there. This is the default on touch screens, where a joystick also appears.
- **Jump to a room.** Use the room list, or click a point on the minimap.
- **View options.** Field of view and eye height (1.55 m to start), what the windows look out on, cove lights, head bob, a picture of the current view saved to your downloads, and full screen.

Walls and furniture block you; doors, passages and open-plan boundaries let you through.

### The look of the walkthrough

Walk mode is drawn like an interior photograph:

- **Outside.** Every window and glass door shows the world outside, bright as it is in a real interior picture: greenery, a city skyline or open sky, as chosen in the view options or the Design toolbar.
- **Daylight.** The sun stands where the home's windows face, high by day and low and warm in the **Warm evening** preset, and falls through the windows and glass doors onto floors, beds and walls. Rooms are brightest by the glass.
- **Lamps.** In the evening and at night lamp shades, pendants, bulbs, downlights and candles glow, and the lamps light pools around them.
- **Cove lights.** Living rooms and bedrooms get a lowered ceiling edge with a hidden warm LED strip that washes the ceiling. They come on with the evening and night presets; **Cove lights** in the view options switches them on or off for the project.
- **Floors.** Marble, stone and tile floors reflect the room, the lamps and the windows softly; polished wood a little.
- **Movement.** Walking eases in and out, with a very slight head bob (**Head bob** in the view options turns it off).

On a computer with a capable graphics card you also get soft shadows, glow around lights, ambient shading in corners, a warm colour grade and depth of field while the tour lingers. When the frame rate drops, reflections and depth of field go first, then the shadow detail. Without a graphics card (some laptops, remote desktops) the walkthrough keeps the outside view and the glowing lamps and leaves out the rest, so it stays smooth.

### The guided tour

Press **Guided tour** to be walked through every room in turn, as in an interior film: the camera glides slowly from room to room, turns as it comes in to frame the room's main piece (the bed, the sofa, the dining table), then pans across to the windows and lingers before moving on. The bar at the bottom shows the room name and size, and has pause, previous room, next room, stop and a speed control. When the tour ends, **Tour again** starts it over.

### Photo mode

The **Photo** button (an aperture, next to the picture button) turns on photo mode. Stand still for a moment and the view turns into a path-traced, photographic picture: light bounces around the room, glass lets the outside in, and glossy floors and mirrors reflect. The first picture appears within a couple of seconds and is ready, as the label above the view says, after about five to ten seconds; it keeps getting sharper and cleaner for a while after that. Move, look around, jump to a room or change the scene and the normal view is back at once; stand still again and it refines again. A paused guided tour is refined too. While photo mode shows its picture, the picture button saves that picture. Photo mode needs a graphics card: on computers without one (or in browsers that render 3D in software) the button is greyed out. The choice is remembered until you close the tab.

## Save, export and share

- **Saving.** Projects are saved automatically in this browser. The header shows **Saved** once a change is stored. Clearing the browser's site data removes them.
- **Export.** In a project, press **Export project file** in the header. You get one `.interio` file holding the plan, the furniture, the drawing underneath it, the source PDF and the pictures you used as murals.
- **Open on another computer.** On the dashboard press **Open file**, or drop the `.interio` file on the page. The project opens as a copy with everything intact. Plain `.json` project files from earlier versions still open.
- **Rename, duplicate, delete.** Hover a project card on the dashboard and use the buttons at its top right. The card also shows the number of rooms, the floor area and how many items the home holds.
- **Undo.** `Cmd/Ctrl+Z` works in every mode, and the header has undo and redo buttons.

## Troubleshooting

- **Something went wrong in one mode.** The message offers **Try again** and **Back to your homes**. Your plan is not affected, and the other modes still open from the tabs in the header.
- **Rooms have the wrong names.** The assistant was off or could not read the page. Rename rooms in Plan mode.
- **Sizes look wrong.** Set the scale on the review screen, or with **Set scale** in Plan mode.
- **A room is missing.** Its walls do not close. Open Plan mode, look at the plan checks, and draw the missing piece of wall.
- **The 3D view is slow.** Close other tabs that use 3D graphics, and prefer a browser with hardware acceleration switched on.
