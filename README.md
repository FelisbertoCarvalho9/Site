# Casa Real Bordados

Static, bilingual website for the Porto and Felgueiras embroidery ateliers. The existing domain and four routes are preserved. No installation, build step or external service is needed to host the generated HTML, CSS, JavaScript and images.

## Preview

With Node.js installed, run `npm run dev`, then open `http://localhost:4173`. No `npm install` is needed. Stop with Ctrl+C. `npm run check` checks JavaScript syntax and `npm test` checks collection search, enquiry context and email generation. `python scripts/check_site.py` checks local links, image references, product records, translation markup and basic accessibility structure.

## Editing

- `scripts/build_pages.py` contains page copy in Portuguese and English, the common header/footer, and the product records. Run `python scripts/build_pages.py` after editing it to regenerate the four HTML files. Python 3.12 or later is supported. Python is only an editing convenience; hosting does not require Python.
- `style.css` contains layout, responsive rules and the logo-derived blue/yellow palette.
- `script.js` handles the language preference, mobile menu, collection search and filters, product dialogs, and email enquiry builder.
- `site-core.js` contains shared collection and enquiry logic, with dependency-free Node tests.
- `images/collection/` contains optimised WebP photographs extracted from the existing catalogue. Each of the 16 tablecloths has a full photograph and a detail view. Names and dimensions are from that catalogue, not the agency preview.
- `images/atelier/` contains optimised versions of the existing photographs and the four process images from page 3 of the catalogue. The logo artwork is unchanged; transparent padding is removed for display.
- The original PDF is still available through an explicit link; it is no longer embedded or downloaded when a visitor browses the collection.

To regenerate the optimised images from the existing sources, run `python scripts/prepare_assets.py` with Pillow and pypdf installed. This is optional; the ready-to-use image files are committed alongside the pages.

## Design and content choices

The December 2026 proposal informed the use of the logo colours, a directly browsable collection, custom orders, classes and Portuguese/English content. The design has its own typography, page structure, photographic compositions and original botanical linework. The drawing game and the agency's code and copy are not reproduced.

Class times, prices and availability are confirmed directly with the atelier. No unconfirmed class timetable, product pricing, delivery promise or customer testimonial is published.

The enquiry form prepares a `mailto:` message in the visitor's email application; it does not send an email automatically or store form details on a server. Alternatively, the visitor can copy the prepared enquiry to their preferred email service; a selectable preview remains available when clipboard access is unavailable. A selected product and catalogue size carry through to the enquiry. The visitor sends the email themselves. The language preference is saved locally when storage is available.

Videos load from YouTube's privacy-enhanced domain only after the visitor chooses to watch. Local images, lazy loading, reduced-motion support, native dialogs, labelled fields, keyboard controls, social metadata, structured business data and a sitemap are included.

These are local repository changes. Publishing continues through the repository's existing hosting workflow.
