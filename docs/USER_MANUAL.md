# End-Panel Sign Studio — User Manual

## 1. Getting started
- Open the studio. The left panel is the editor; the right side is a live, true-to-size preview.
- A short tour appears on your first visit. Everything you design stays in your browser — no account needed.
- Use **Undo / Redo** (Ctrl+Z / Ctrl+Shift+Z) freely. Switch the editor language (English, Español, Français) from the toolbar.

## 2. The Content tab
- **Collection preset**: pick Adult Fiction, Nonfiction, Young Adult, Mid Grade, Kids, Genealogy, Holds or a Library of Congress preset to fill in sensible titles, ranges, icons and colors.
- **Library header**: your library's name across the top. Toggle it off for a cleaner sign.
- **Title** and **primary call-number range**: the two most important lines. Keep the range short, e.g. `FIC A – G` or `500 – 599`.
- **Sub-ranges**: one line per Dewey range, LC class or genre.
- **Aisle number**, **floor / zone tag**, **arrow** and **footer note** are optional wayfinding helpers.
- **Icon**: a small symbol to help visitors recognize the section at a glance.
- **QR code** and **Braille reference**: placed automatically so they never cover text, the footer, or each other.
- **Text direction**: choose right-to-left for Arabic, Hebrew and similar scripts.

## 3. The Template & Style tab
- Choose one of five looks: **Modern Civic Bold**, **Editorial Classic**, **Wayfinding Split**, **Playful Geometric**, or **Full-Bleed Image**.
- Set primary, accent, text and background colors. **Reset to collection default** restores the preset palette.
- A contrast warning appears if text is hard to read against its background — fix it before printing.
- Pick heading and body fonts, including Noto fonts for non-Latin scripts. Size sliders control title, call number and body text.
- **Background image**: drag in a PNG, JPG or WebP. Adjust fit, focal point, tint color, tint strength and blur so text stays legible. Use images at least 150 pixels per inch of sign width.

## 4. The Size & Layout tab
- Presets: Letter, Tabloid, standard 12" × 18" end panel, narrow 6" × 18", 18" × 24" poster, and A4–A1.
- **Custom size**: any width and height from 3" to 48". Switch between inches and centimeters.
- **Orientation** swaps width and height. **Padding** and **Border** control the frame.
- A viewing-distance hint tells you whether your text is large enough to read from across the room.

## 5. Saved signs and batches
- Type a name and press **Save**. Saved signs can be loaded, duplicated or deleted.
- **Export JSON / Import JSON** moves your saved signs to another computer.
- **CSV import** builds a whole aisle run at once. Columns: `title, range, subranges, aisle, zone, footer`. Rows with no range are skipped.
- **All as one PDF** puts every saved sign on its own page.
- **Library defaults** remember your header and footer for every new sign.

## 6. Sharing with other branches (optional)
- Sign in from the Saved tab to create a library workspace or join one with an invite code.
- Shared signs are visible only to members of that library. Local signs remain on your computer either way.

## 7. AI wording helper (optional, signed-in)
- Enter the collection name, call-number range and intended readers (e.g. "teens", "genealogy researchers").
- The helper suggests a title, range wording, topic lines, footer and a size hierarchy, with a short reason. Review and press **Apply** to use it.

## 8. Preflight and printing
- Before every export, **Preflight** checks for clipped text, text too close to the trim edge, characters the chosen font can't show, a background photo that won't load, overlapping QR/Braille, and size mismatches.
- **Export PNG** saves a 300 DPI image. **Export PDF** saves an exact-size PDF. **Print** sends just the sign to your printer — set scale to 100% / "Actual size".
- **Print-shop PDF** adds 0.125" bleed and crop marks. **Two-sided PDF** creates a back side with arrows mirrored.
- Colors are designed on screen (RGB). Ask your print shop for a proof if exact brand colors matter.

## 9. Tips for good signs
- One idea per sign: section name plus call-number range.
- Hang end panels so the range is near eye level, and use high-contrast colors.
- Keep the same template and colors across a floor so visitors learn the pattern.
- Braille shown here is a visual reference; order tactile signs from an ADA sign vendor.

## 10. Privacy
- No patron data is collected. Signs stay in your browser unless you choose to share them with your library.

## Moving, rotating, removing and curving elements
Click any text, icon, arrow, band, frame, divider line, badge or decorative shape on the sign and drag it. You can also choose an element by name in the editing panel, which is useful for frames and layered shapes. Positions snap to the grid chosen in the **Snap grid** box (1/16" to 1/2", or Off).

With an element selected you can change its size, enter any rotation angle, nudge it with the arrow buttons, or use **Curve** to bend text along a round arc (positive arches up, negative curves down). **Remove this element** hides it without deleting its wording or settings. Restore removed elements from the list in the editing panel. **Reset this element** restores its original position, size, angle, curve and visibility; **Reset all element changes** resets the whole layout.

**Editing text:** double-click any text on the sign to type right in it (press Esc or click away when done). When a text element is selected, the editing panel also lets you change its wording, font and color. On the Content tab, **Text fonts & colors** sets a font and color for each piece of sign text, and **Your text boxes** lists every text box you added so you can edit its wording, font and color from the left menu.

## Custom icons
On the Content tab, open **Icon** and choose **Upload your own icon**. SVG, PNG, JPG and WebP files up to 2 MB are supported. The uploaded icon stays with the sign when you save, share or export it, and keeps its original colors. Choose any built-in icon instead, or use **Remove upload** to delete the uploaded file from the sign.

## Matching colors to a photo
When you upload a background photo on the Style tab, the sign colors are picked from the photo automatically (untick "Match sign colors to uploaded photo" to keep your colors). **Match colors to this photo** re-applies it any time. Text colors are checked for readable contrast.

## Building a fully custom panel

Choose **Blank Page** on the Style tab, or click **Start with a blank page** in the element panel over the preview. Use **Add element** to place text, boxes, circles, lines and icons. Each one can be moved on the snap grid, resized, rotated, recolored and (for text) curved. **Delete this element** removes an added element for good. Added elements also work on top of any of the five templates.

## Tools tab: production, batch and accessibility

- **Print on office paper (tiling):** splits a large sign across Letter or Tabloid sheets. Each page is numbered (row and column), has corner marks, and a dashed line shows the overlap to glue or tape.
- **Mounting hardware:** pick a channel, acrylic frame or clip style. A red striped area on the preview shows what the holder will hide, and the print check warns about text, QR codes or braille under it. Measure your own holders, as sizes vary by vendor.
- **Vector export (SVG):** text stays as text and scales cleanly. Some design apps open it as an embedded web page; use the PDF if yours does.
- **Catalog QR code:** pick your catalog system (BiblioCommons, Aspen, Vega, Polaris, SirsiDynix, Koha, Evergreen, WorldCat), enter its address, and the QR code links to a search for the sign's call numbers.
- **Shift helper:** upload a shelflist CSV with a "call number" column and optional "items" count, choose the number of panels, and the studio sorts and splits it evenly. Changing where one panel ends moves the next panel's start to match. "Create signs" adds them to Saved.
- **Batch style sync:** applies the current sign's colors, fonts, template and layout to every saved sign while keeping each sign's wording, call numbers and aisle.
- **Audit & print shop:** an aisle audit sheet (6 thumbnails per page with checkboxes) and a CSV manifest with file names, sizes, aisles, substrate and finish.

**Second-language title** (Content tab) adds a smaller italic line under the title. **Braille** can now show Grade 2 (contracted) as well as Grade 1; it is a reference for your sign fabricator. The print check also adds ADA hints: capital letters under 5/8", condensed call-number fonts, and low contrast.

## Collection presets & template groups

Presets are grouped into **Adult & Fiction**, **Youth & School**, **Media & AV**, **Dewey, LC & BISAC** and **Community & Services** (28 in total, including DVDs, Audiobooks, Video Games, Mystery, Sci‑Fi & Fantasy, Romance, Graphic Novels, Large Print, Board Books, Early Readers, Kids Nonfiction, Parenting, Library of Things, En Español, Periodicals, New & Noteworthy, Biography and Cooking).

Templates are grouped by style. New styles: **Architectural Minimalist**, **High-Contrast ADA** (with a reserved braille zone), **Aisle Ribbon Navigator**, **Shelf-Edge Strip** (switches the sign to 11″ × 3″), **Bilingual Symmetrical** (title and second-language title side by side) and **Heritage Carnegie**.
