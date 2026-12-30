# 1. Audit of the previous chatbot

**What was reviewed:** the chatbot in `5thelement-website-2026-08-07.zip`: its server code (`src/app/api/chat/route.ts`), its reply logic (`src/lib/assistant-brain.ts`), its chat window (`src/components/assistant/Assistant.tsx`) and every content file it reads.

## What was good, and has been kept

- The chat window design, position, launcher and motion.
- Five languages with right-to-left Arabic, and all the opening questions.
- Facts read from the website's own content files, not typed into the bot.
- It worked without an AI key, and used Claude when a key was present.

## What held it back

| Finding | Effect on a prospective client |
|---|---|
| Fourteen fixed replies chosen by keyword | Of the 127 opening messages in our tests, 62 received the same general "Happy to help with that" reply |
| Keywords matched inside other words ("sim" in "simple", "stand" in "understand") | Confident replies about the wrong subject |
| No memory of the conversation in code | "How much would that be?" had no meaning |
| No qualification and no destination for enquiries | A visitor ready to buy was told to write an email, and nothing was captured |
| The conversation was lost on every page change | Following a link to a case study ended the chat |
| "One working day" reply promise | Not published on the English site, so not a verified commitment |
| The Claude instructions said never to admit being an AI | A trust and transparency risk |
| No check on what Claude wrote | A wrong figure or client name could have been shown |
| The visitor limit trusted an address the visitor can type | The limit could be bypassed |
| The old phone number was still in the content | The bot quoted it. It has been removed from the website content |

## Points in the website content for your team to confirm

The assistant uses the facts on the live website, read on 30 December 2026. These points on the live site are worth settling:

1. It says **22 countries**, but lists **36**.
2. The Arabic, Russian and Spanish pages say **65 campaigns in seven countries**, just above the 750+, 22 and 70 figures.
3. It says **"45+ brands"**; the client list names **103**.
4. The website files in this package show different figures: **1,500+ campaigns, 37 countries and 71 cities**. If those pages go live, the website and the assistant will disagree until one is changed.
5. The Arabic, Chinese, Russian and Spanish contact sections promise a reply within one working day; the English one does not. The assistant makes no such promise in any language.

## Outside the chatbot

A security check of the website's third-party packages reports 12 known issues (1 critical, 8 high, 3 moderate). They were there before this work, and the assistant's two new packages add none. The critical one is in Next.js, the framework the site runs on. It needs its own update and test, so it was left alone here.
