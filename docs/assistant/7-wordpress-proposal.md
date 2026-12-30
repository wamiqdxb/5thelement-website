# 7. WordPress CMS integration (Phase 2 proposal)

**Planning only. Nothing here has been built.**

## Goal

Your team edits FAQs, services, knowledge, flows, replies, case studies and contact details in WordPress. No code, and no developer for everyday changes.

## Recommendation

Use WordPress as the **editing desk**, and keep the website and assistant as they are. When an editor publishes, the site fetches the content, checks it and starts using it. If WordPress is down or an entry is faulty, the assistant carries on with the last good version.

```mermaid
flowchart LR
  E([Editor]) --> W[WordPress]
  W -- "Publish" --> H[Signed notification]
  H --> S[Website fetches changes]
  S --> V{Valid and complete?}
  V -- "Yes" --> T{Test questions pass?}
  T -- "Yes" --> L[(Live content)]
  T -- "No" --> N
  V -- "No" --> N[Keep last good version, tell the editor why]
  L --> A[Assistant and website]
```

Two alternatives were set aside. Rebuilding the site as a WordPress theme would discard the current design. A third-party chatbot plugin would lose the fact checks and the agreement step.

## What editors would manage

| In WordPress | Fields | Replaces |
|---|---|---|
| FAQs and topics | Topic, example questions, answer, group, language | `intents.json`, `replies.*.json` |
| Services | Name, description, keywords, featured case studies | service parts of `homepage.json`, `lexicon.json` |
| Case studies | Client, sector, market, objective, results, link | `case-studies*.json` |
| Clients and markets | Name, sector, logo; country, city | `clients.json`, `markets.json` |
| Qualification steps | Situation, details in order, which are required | `config.json` journeys |
| Assistant replies | Greeting, questions, buttons, handover sentence | `replies.*.json` |
| Contact details and figures | Email, address, offices, campaign totals | `site.json`, `live-site.json` |

The conversation **steps** would be editable: which details are asked, in what order, and with what wording. The **safeguards** would stay in code: no prices, agreement before sending, and checks on every figure.

## Building it

- **WordPress:** Advanced Custom Fields Pro for the forms, WPML or Polylang for the five languages, and a small custom plugin for the notification and a "Test this answer" button.
- **Website:** only `content.ts` in the assistant and the matching loader for site content change. The existing content checks are reused.
- **Security:** a read-only WordPress account for the site, signed notifications, two-step sign-in for editors, and WordPress on its own address, such as `cms.5thelementmea.com`, closed to search engines. Enquiries are **not** stored in WordPress.

| Role | Can |
|---|---|
| Editor | Draft FAQs, replies and case studies |
| Approver | Publish them |
| Administrator | Change contact details, qualification steps and the handover sentence |

## Stages

| Stage | Outcome |
|---|---|
| 1. Set up | WordPress, fields and roles; current content imported |
| 2. FAQs, replies and contact details | The team's most frequent edits go live first |
| 3. Case studies, clients, services and markets | Website and assistant share one source |
| 4. Qualification steps and the test button | Editors can adjust flows safely |
| 5. Handover | Training, guide, backup and recovery test |

Each stage can go live on its own, and the current files remain as the fallback throughout.

## Risks

| Risk | Safeguard |
|---|---|
| An edit causes wrong answers | Approval step, automatic test questions, one-click return to the previous version |
| WordPress is offline or attacked | The site keeps its own copy and never depends on WordPress to answer |
| Translations fall behind | Languages marked as out of date; the last approved version stays live |
| Unverified claims are entered | Results need a source before they can be published |

## Decisions needed before starting

1. Where WordPress will be hosted, and who will maintain it.
2. Who may publish, and who must approve.
3. Whether to buy WPML or use Polylang, and who translates.
4. Whether enquiries should also go to a CRM, and which one.
