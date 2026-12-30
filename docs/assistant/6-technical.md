# 6. Technical guide

## How a message is handled

```mermaid
flowchart LR
  W[Chat window] --> R["/api/chat: size, rate and format checks"]
  R --> E[Conversation manager]
  E --> C[Built-in intent recognition]
  E --> D[Detail extraction]
  E --> F[Published facts]
  R -. "open questions, if a key is set" .-> M[Claude]
  M --> G{Fact check}
  G -- "Pass" --> E
  G -- "Fail, slow or unavailable" --> C
  E -- "Agreed to send" --> L[Enquiry store and email]
```

Claude can improve understanding and wording. It cannot choose the next question, skip the agreement step, send an enquiry or show an unchecked figure. Those are fixed in code.

| File in `src/lib/assistant/` | Role |
|---|---|
| `engine.ts` | Conversation manager |
| `classifier.ts` | Built-in intent recognition, trained at start-up from `intents.json` (about a second) |
| `entities.ts` | Finds email, phone, name, company, budget, timing, place, sector |
| `facts.ts` | Every fact the assistant may state, read from `content/assistant/live-site.json` |
| `model.ts` | The only file that talks to Claude |
| `guard.ts` | Rejects unpublished figures, prices, links, promises and claimed actions |
| `leads.ts` | Rating, storage and email |
| `content.ts` | Loads `content/assistant/*`; the one file to change for WordPress |

## Settings (`.env.local` on the server)

| Setting | Needed for |
|---|---|
| `ASSISTANT_LEADS_DIR` | **Required.** Full path outside the release folder, for example `/var/www/5e/data/leads`. Each deployment replaces the release folder, so enquiries stored inside it would be lost |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_TO_EMAIL` | **Required** for enquiries to arrive by email |
| `ANTHROPIC_API_KEY` | Strongly recommended. Without it the built-in recognition is used |
| `ASSISTANT_MODEL` | Optional. The default is the model the site already used, `claude-sonnet-5` |
| `ASSISTANT_RATE_PER_MINUTE`, `ASSISTANT_LEADS_PER_HOUR` | Optional limits per visitor (30 and 5) |

If neither email nor storage is set, visitors are told honestly that the enquiry could not be sent.

## Going live

1. Add the settings above and create the enquiries folder, writable by the site's user.
2. Update the rate limit in nginx to match `deploy/nginx.conf.example` (30 a minute; the previous 10 would interrupt a genuine enquiry).
3. Deploy as usual, then send one test enquiry and confirm that it arrives by email and in `leads.jsonl`.
4. With a key set, run `node tests/assistant/blind.mjs` against a staging copy and read the replies before opening it to the public.

**To go back:** redeploy the previous release. Enquiries are kept.

## Changing the content

All wording is in `content/assistant/`. Rebuild and restart after a change.

| File | Contains |
|---|---|
| `replies.<language>.json` | Every reply, question and button |
| `intents.json` | Topics and example questions. Add examples here to teach it new wording |
| `lexicon.json` | Vocabulary for services, sectors, places and timing |
| `live-site.json` | Facts from the live website, read on 30 December 2026: figures, services, clients, markets, published work, contact details. **It does not update by itself.** When the website changes, change this file too |
| `config.json` | Details asked per situation, ratings, featured case studies, AI settings |
| `prompt.md` | Instructions for Claude |

A mistake in a file stops the assistant from loading it and names the problem, so run the tests after any edit.

## Personal data

- Conversation details stay in the visitor's browser tab until they agree to send.
- Email addresses and international phone numbers are masked before a message goes to Claude. Names and companies can be sent, because they help it reply naturally.
- Stored enquiries are plain text on the server. Decide how long to keep them, and mention the assistant in the privacy notice.

## Tests

```
npm run build
node tests/assistant/integration.mjs                      # starts its own servers
node tests/assistant/run.mjs http://localhost:3000        # needs ASSISTANT_DEBUG=1 and raised limits
node tests/assistant/blind.mjs http://localhost:3000
```

Use a throwaway `ASSISTANT_LEADS_DIR` when testing, because the scenarios submit enquiries.

## Known limits

- Limits are held in memory, which suits the current single server process. Several processes would need a shared store.
- Built-in recognition misses about one unfamiliar question in four. See the testing report.
