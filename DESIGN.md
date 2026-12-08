# Lately Lebanon design guide

One set of rules for the storefront. The values live in `web/src/app/globals.css` (`@theme`) and in the shared
components in `web/src/components/store/sections.tsx` and `web/src/components/ui/`. When in doubt, use the
shared component instead of writing classes by hand. The admin panel follows the same tokens but is a tool, not
part of this guide.

## Audit (before this pass)

What was inconsistent, page by page:

- **Titles.** Page titles used five sizes: `text-5xl` (cart, checkout, saved, search, error), `text-5xl sm:text-6xl`
  (shop, track, info pages, brand page), `text-5xl sm:text-7xl` (brands), `text-display` up to 96px (order
  confirmation, 404) and `text-4xl sm:text-5xl` (product). The home hero used its own `lg:text-[2.75rem]
  xl:text-[3.25rem]`. Section titles were `text-3xl sm:text-4xl` in some places and `text-4xl sm:text-5xl` in others
  (home "about" block). Card titles were `text-lg`, `text-xl`, `text-2xl` and `text-[1.75rem]` depending on the
  section. Info page headings were sans `text-lg font-medium` while every other heading was serif.
- **Body text.** Three hand-picked sizes, `text-[15px]` (32 uses), `text-[17px]` (7) and `text-[13px]` (1), next to
  `text-sm` and `text-base`.
- **Corners.** Square everywhere except the new home hero (rounded cards, buttons and perks strip, `rounded-2xl` and
  `rounded-md`) and the checkout payment logos (`rounded-md`).
- **Dividers.** Black lines under the brands page title and the brand cover, around the About photo and the brand
  logo, on top of every section heading, on the shop toolbar (top and bottom, grey), above the product description,
  under the order summary total. Empty states used dashed borders, nothing else did.
- **Colours.** Three greens doing the same job (`olive #5b6339`, `forest #2f4a3a`, `success #4b6332`), two hard-coded
  hex values in the warning badge, an unused `olive-soft`.
- **Buttons.** Shared `Button` (h-11 / h-14), plus hand-built buttons on the hero (h-12, rounded), contact page
  (olive, h-14), product page share and save buttons (h-14, not uppercase), the promo field and the shop price
  filter (raw inputs with their own borders).
- **Cards.** Featured brands on the home page were boxed tiles in a 1px grid; the brands page used open cards; the
  hero cards were rounded tiles; the product page brand box and the summaries were bordered panels.
- **Spacing.** Section gaps of `pb-20`, `pt-16`, `pt-20`, `pt-24` and `mb-20`; heading margins of `mb-6`, `mb-8`,
  `mb-10` and `mb-12`.
- **Images.** Some photos had a black frame (About, brand logo, brand cover), others none.

## Rules

### Type

Two families: Fraunces (serif) for every heading, Geist (sans) for everything else. Headings are always weight 400,
sans emphasis is weight 500. No other weights.

| Token            | Size                                   | Used for                                                    |
| ---------------- | -------------------------------------- | ----------------------------------------------------------- |
| `text-title`     | 40px to 56px (fluid), line height 1.02 | The one `h1` on every page, including the home hero          |
| `text-heading`   | 28px to 36px (fluid), line height 1.1  | Section titles (`h2`)                                        |
| `text-subheading`| 24px, line height 1.15                 | Large cards (brand cards, hero cards), empty states, intros |
| `text-card`      | 18px, line height 1.3                  | Product cards, cart lines, categories, info page questions  |
| `text-lead`      | 17px, line height 1.6                  | The sentence under a page or section title                  |
| `text-body`      | 15px, line height 1.65                 | All running text                                            |
| `text-sm`        | 14px                                   | Meta, hints, prices in cards, form help                     |
| `.label`         | 11px, uppercase, 0.14em tracking       | Kickers, filter group names, small links, badges            |

Heading order is always h1, then h2 for sections, then h3 inside them. A section without a visible title does not
get a heading.

### Spacing

Tailwind's 4px scale, but only these steps for layout: 2, 3, 4, 6, 8, 10, 14, 20, 24.

- **Container:** `Container`, max 1440px, side padding 16 / 24 / 40px.
- **Page top:** every page starts with `PageHeader`: 40px top padding (56px on large screens), 40px below the header
  block (48px on large screens).
- **Sections:** every section on a page is a `Section`: 80px below it, 96px on large screens. The footer adds the
  same space above itself.
- **Section title:** `SectionHeading`, 32px below it (40px on large screens).
- **Grids:** product grids 16px / 24px column gap and 40px row gap; all other card grids 24px both ways.
- **Inside panels:** 24px padding (20px in drawers and small boxes).

### Corners

Square is the rule. `border-radius: 0` is set on every element in the base layer and nothing overrides it except:

1. **Radio buttons** are full circles. The circle is how people tell "pick one" apart from a checkbox, so it carries
   meaning, not decoration.
2. **Third-party logos** (Whish, BoB, OMT) keep the shape drawn into their artwork. No CSS rounding is added.

Nothing else is rounded: no rounded buttons, cards, inputs, badges, chips, images or the WhatsApp button. The home
hero, which was rounded in the client mockup, follows the square rule too.

### Dividers

- **Ink line (1px, `border-ink`):** structure only. Under the header, above the footer, and on top of every
  `SectionHeading`. Never around photos, never under a page title.
- **Hairline (1px, `border-line`):** between items of the same list (cart lines, filter groups, info page sections,
  order rows, menu items) and as the edge of a panel or input.
- **Whitespace:** between sections, between cards in a grid, and between a title and its content. If whitespace is
  enough, there is no line.
- No dashed or double lines.

### Colour

| Role          | Token              | Value     |
| ------------- | ------------------ | --------- |
| Background    | `sand`             | `#f4efe6` |
| Surface       | `paper`            | `#fbf8f2` |
| Sunk surface  | `sand-deep`        | `#ebe3d5` (image placeholders, hero cards, chips) |
| Text          | `ink`              | `#1b1815` |
| Body text     | `ink-soft`         | `#3d3832` |
| Muted text    | `muted`            | `#6b635a` |
| Border        | `line`             | `#d8cfc0` |
| Input border  | `line-strong`      | `#b9ad9a` |
| Accent        | `terracotta`       | `#a8492a` (kickers, sale, active filter, hover on text links), `terracotta-dark` on hover |
| Green         | `olive`            | `#4f5e38` (icons in feature strips, payment, WhatsApp, progress) |
| States        | `danger`, `success`, `warning` and their `-soft` backgrounds | form errors, order states |

No hex values in components. `olive` replaces the old `forest` and `olive-soft`.

### Components

- **Buttons** (`Button`, `ButtonLink`, `buttonClass`): `primary` (ink fill) for the main action, `secondary` (ink
  outline) for the second action, `ghost` for quiet actions, `danger` only in admin. Sizes: `lg` (56px, uppercase)
  for page calls to action, `md` (44px) in forms and toolbars, `sm` only in admin. Hover inverts or darkens, focus
  is the global 2px ink outline. Nothing builds its own button.
- **Text links:** `.link-underline` (underline grows on hover). Small navigational links use `.label` with it.
- **Inputs** (`Input`, `Select`, `Textarea`, `Checkbox`, `Radio`): 44px tall, `line-strong` border, `paper`
  background, ink border on focus, `danger` border when invalid.
- **Chips** (`Chip`): 32px, `sand-deep` fill, used for active filters and quick links. Removable chips have an ×.
- **Product card** (`ProductCard`): 4:5 photo on `sand-deep`, brand label, serif name, price. No border.
- **Brand card** (`BrandCard`): 3:2 photo, logo + serif name, three-line story, product count over a hairline.
  Same component on the home page and the brands page.
- **Panel** (`Panel`): `paper` surface with a hairline border and 24px padding. Used for summaries, notes, the perks
  strip, the product page brand box and empty states (`EmptyState`).
- **Badges:** square, `.label` text, 24px tall.
- **Icons:** 20px inside controls, 24px in the header, 32px in feature strips. Thin 1.4 stroke, square caps.
- **Images:** always `object-cover` on a `sand-deep` placeholder, no frame. Hover zoom on cards is 3% over 700ms.
- **Shadows:** none.

### Responsive

- Grids step 1 or 2 columns on phones, 2 or 3 on tablets, 3 or 4 on desktop. Product grids are always 2 columns on
  phones.
- Two-column page layouts (title left, content right) stack with the title first.
- Filters, menus and the bag open in a drawer below 1024px.
- Calls to action stack full width on phones, side by side from 640px.

## Deliberate exceptions

- The order confirmation and 404 pages use `text-title` like every other page; the old extra-large display size is
  gone.
- The home hero card uses `paper` with no border because it sits directly on the page background like a photo.
- The home hero photo is cut on a diagonal (`clip-path`) as in the client mockup. It is a shape on the photo, not a
  rounded corner, so the square rule still holds.
- The product cut-outs on the two hero side cards use `mix-blend-multiply` so their white edges disappear into the
  card colour.
- The search overlay keeps an ink line along its bottom edge because it opens out of the header and acts as part of it.
- An ink border marks a **selected state** where a fill would hide the content: the active product gallery thumbnail
  and the chosen payment method. A state is not a divider, so the ink line rule doesn't apply.
- The track page progress bar uses a 2px `olive` top border for completed steps. It is a progress indicator, not a
  divider.
- Order totals (bag, checkout, tracked order) sit under a `line-strong` hairline so the total reads as the end of the
  list.
- On the About page the first paragraph of each numbered group is set in serif `text-card` as a lead-in. The copy
  itself is unchanged.
