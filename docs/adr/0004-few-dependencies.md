# 0004. Few dependencies

Date: 2026-12-29. Status: accepted.

**Decision.** The address owns view state; TanStack Query owns requests. Plain
CSS from design tokens. Two typed dictionaries for the languages. Native HTML
elements before component libraries.

**Left out.** Tailwind, shadcn and Radix, Zustand, an i18n library, a search
library, offline support.

**Consequences.** A few controls are written by hand. A new runtime dependency
needs its own record.
