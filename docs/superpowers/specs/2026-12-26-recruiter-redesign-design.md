# Recruiter-first redesign

## Intent

The portfolio exists to get Bryan hired. Primary reader: a recruiter who arrives from LinkedIn or a
CV link, often on a phone, and gives it under a minute. Within the first screen they must learn the
role, current job, availability and location, and see a reason to believe it. CV and contact stay
one click away on every page. Hiring engineers are the secondary reader; project pages serve them.

## Findings (live site, 2026-12-26)

- Prerendered HTML contains raw i18n keys (`<title>seo.home.title | StevSant`) and no content:
  `TranslateService` and `PortfolioDataService` skip loading on the server.
- No `og:image`. Detail routes are client-only; `/projects/22` has the home title and canonical.
- Unlayered `html * { transition: ... }` in `styles/base.css` beats Tailwind's layered `transition-*`
  utilities, so transforms and opacity snap.
- Throttled mobile: LCP about 5.6s. The banner is 5778x2000; Material Symbols is 448 KB; most API
  calls start only after bootstrap. `Inter` is declared but never loaded.
- The hero banner has a baked-in frame and shadow that render as grey bands behind the name.
- Experience lists oldest first, so the current role is last.
- Skills: about 50 star ratings, plus large empty boxes. Kafka, Django, Bash and AWS icons are
  invisible on dark themes; LangGraph, OpenAI and others return 403/404.
- Project cards are identical and awards are buried in descriptions.

## Design decisions

- Identity: extend the existing `StevSant@dev:~$` prompt. Precise and quiet, not a hacker costume.
- Type: self-hosted variable woff2 with `font-display: swap`. Instrument Sans for text and headings,
  JetBrains Mono for dates, metadata and the prompt. Exposed as `--font-display`, `--font-body`,
  `--font-mono`.
- Headings: left aligned, sentence case, real size (about 1.75rem to 2.5rem), replacing the tiny
  centred tracked-uppercase labels and underline bars.
- Colour: keep all four themes and their tokens. Never hardcode colours in components.
- Layout: one `max-w-6xl` container; content edges align with the navbar. Vary section composition.
- Motion: one orchestrated hero entrance, restrained reveals, and a shared-element view transition
  from a project card image to its detail hero. Animate only transform and opacity, 150-500ms. Honour
  `prefers-reduced-motion`. Content must be visible without JavaScript.
- Home order: hero, proof strip, selected work, current experience, skills summary, about with
  globe, contact call to action.
- Skills: group by strength and evidence (projects and roles using each skill), without star scores.

## Shared contract

`SectionHeadingComponent`, selector `app-section-heading`, at
`@shared/components/section-heading/section-heading.component`.
Inputs: `heading` (required string), `subheading` (string, default ''), `level` (1 | 2, default 2).
Inner pages use `level` 1.

View-transition name for a project image: `project-image-<id>`, on both card and detail hero, unique
within a page.

## Constraints

- Never invent facts, metrics, employers or testimonials. Use existing database content only.
- No writes to the remote Supabase project; it is production. Report content suggestions instead.
- User-facing text goes in both `es.json` and `en.json`.
- Preserve analytics tracking (`appTrackInterest`, CV download tracking).
- Repo rules apply: standalone components, signals, one definition per file, no hardcoded config.

## Non-goals

Dashboard redesign, new CMS fields, a blog.

## Approaches considered

1. Patch bugs only: cheap, but leaves the weak first impression.
2. Recruiter-first restructure on the current stack and content (chosen).
3. Rebuild on another framework: discards a working CMS and analytics for no recruiter benefit.
