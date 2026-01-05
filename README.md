# Lead Generation Revenue Sprint (Jekyll site)

This repository is a simple GitHub Pages / Jekyll site for generating leads for local businesses, plus a lightweight “revenue sprint” playbook and outreach tooling.

## What this is (and isn’t)

- **Is**: a practical system to close a paid pilot quickly by offering a clear, ethical service (lead gen / SEO / web improvements), using fast outreach + tight fulfillment.
- **Isn’t**: a “get rich quick” scheme, automation spam, or anything illegal. There are **no guarantees** of income.

## Site pages

- `index.md`: landing page + contact form
- `revenue-sprint.md`: step-by-step system (offer → outreach → close → deliver → upsell)
- `pricing.md`: simple pilot pricing + scope boundaries

## Outreach automation (optional)

In `scripts/`, you’ll find a small Python script that:
- takes a `leads.csv`
- fills in a template
- outputs ready-to-send outreach drafts (no external dependencies)

### Quick start

1) Create your leads file:

- Copy `scripts/leads.example.csv` to `scripts/leads.csv` and edit it.

2) Generate drafts:

```bash
python3 scripts/generate_outreach.py
```

3) Review drafts in `scripts/outreach_emails/` and send manually.

## Run locally (optional)

If you have Ruby + Bundler installed:

```bash
bundle exec jekyll serve
```

Then open the local server URL Jekyll prints.