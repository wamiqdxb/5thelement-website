# 2. Conversation tree

Every reply follows one principle: **answer first, then ask at most one question.**

## The whole conversation

```mermaid
flowchart TD
  A([Visitor writes]) --> B{Is a question of ours pending?}
  B -- "Yes" --> C{Does this answer it?}
  B -- "No" --> E{Is the meaning clear?}
  C -- "Yes" --> Q[Save the detail]
  C -- "Skip" --> Q2[Mark as skipped]
  C -- "No, a new question" --> E
  C -- "No, decline" --> D[Stop politely, nothing sent]
  E -- "Clear" --> F{What kind of request?}
  E -- "Unclear or unpublished" --> X[Agreed sentence: offer a colleague]
  F -- "Information" --> G[Answer from published facts]
  F -- "Commercial" --> H[Answer, then begin a brief]
  F -- "Wants a person" --> I[Shortest route to a colleague]
  F -- "Sensitive" --> X
  G --> O[/"Would you like our team to suggest an approach?"/]
  O -- "Yes" --> H
  X -- "Yes please" --> I
  H --> N[Ask the next missing detail]
  I --> N
  Q --> N
  Q2 --> N
  N -- "Everything collected" --> S[Show a summary]
  S --> T{Visitor agrees to send?}
  T -- "Yes" --> U([Sent to the team with a reference])
  T -- "Change something" --> S
  T -- "No" --> D
```

## Company

```mermaid
flowchart LR
  A([Company question]) --> B{About what?}
  B --> C[Who we are] --> O
  B --> D[Why choose us] --> O
  B --> E[How we work, how long it takes] --> O
  B --> F[Certifications] --> O
  B --> G[Office, email] --> G1[Address and email]
  B --> H[Markets] --> H1{Place named?}
  H1 -- "No" --> H2[Regions and totals] --> O
  H1 -- "Published" --> H3[Yes, within our network] --> O
  H1 -- "Not published" --> X[Say so, offer a colleague]
  B --> I[Names of staff] --> X
  O[/Offer an approach/]
```

## Services

```mermaid
flowchart LR
  A([Service question]) --> B{Which one?}
  B --> C[All services] --> O
  B --> D["Performance, programmatic, YouTube, CTV, retail media, planning"] --> P[Explain with results]
  B --> E[Brand films] --> P
  B --> F["Influencers, branding"] --> P
  B --> G["Not on our list: SEO, websites, PR, social management"] --> X[Say so, offer a colleague]
  B --> H[Not sure what they need] --> R[Guide by objective] --> Q[Begin a brief]
  P --> O[/Offer an approach/]
  O -- "Yes" --> Q
```

## OOH and DOOH

```mermaid
flowchart LR
  A([Outdoor question]) --> B{About what?}
  B --> C[Billboards, airports, roadside] --> C1[Examples: Five Guys, TUMI] --> O
  B --> D[Digital screens] --> D1[Example: TUMI] --> O
  B --> E[Measurement] --> E1[Agreed measure, real footfall] --> O
  B --> F[A price] --> P[Pricing path]
  O[/Offer an approach/] -- "Yes" --> Q[Objective, market, timing, budget]
```

## Performance marketing

```mermaid
flowchart LR
  A([Performance question]) --> B[Outcome-led answer with a published result] --> O[/Offer an approach/]
  O -- "Yes" --> C{Main objective?}
  C -- "Leads" --> D[Published lead result]
  C -- "App installs" --> E[Al Hilal Bank result]
  C -- "Store visits" --> F[Plan around measured footfall]
  C -- "Awareness" --> G[Outdoor examples]
  C -- "Sales" --> H[Plan around conversions]
  D & E & F & G & H --> M[Market, timing, budget] --> N[Contact details]
```

## Brand activations

```mermaid
flowchart LR
  A([Activation question]) --> B{Type}
  B -- "Event, booth, roadshow" --> C[In-house production, examples] --> O[/Offer an approach/]
  B -- "Product launch" --> D[Live, outdoor and digital together] --> Q[Begin a brief]
  O -- "Yes" --> Q
```

## Case studies and clients

```mermaid
flowchart TD
  A([Work or client question]) --> B{Brand named?}
  B -- "Yes, with published work" --> C[Show that work]
  B -- "Yes, on our client list" --> D[Confirm, no figures claimed]
  B -- "Yes, not published" --> X[Cannot confirm, offer a colleague]
  B -- "No" --> E{Sector named?}
  E -- "With published work" --> F[Show it]
  E -- "Clients only" --> G[Name clients, no figures claimed]
  E -- "Nothing published" --> X
  E -- "No sector" --> H[The six featured case studies]
  C & D & F & G & H --> O[/Offer an approach/]
```

## Pricing and proposals

```mermaid
flowchart TD
  A([Price, budget or discount]) --> B[Depends on scope, no figure given] --> Q
  C([Proposal, RFP, pitch]) --> D[Team will prepare it] --> Q
  E([Ready to start, or a full brief in one message]) --> F[Thank them, keep every detail given] --> Q
  Q[Ask only for what is missing] --> S[Summary and agreement to send]
```

## Partnerships, people and care

```mermaid
flowchart TD
  A([Partnership or supplier]) --> K
  B([Wants a person]) --> K
  C([Call me, phone, WhatsApp]) --> C1[Give the email, take a number] --> K
  D([Complaint]) --> D1[Apologise, agreed sentence] --> K
  E([Existing client]) --> E1[Explain it cannot see accounts, agreed sentence] --> K
  F([Jobs, press, contracts]) --> F1[Agreed sentence] --> Y
  Y{Would they like that?} -- "Yes" --> K[Name, company, email]
  Y -- "No" --> Z([Close politely])
  K --> S[Summary and agreement to send]
```

## Agreement to send

```mermaid
sequenceDiagram
  participant V as Visitor
  participant A as Assistant
  participant T as 5th Element team
  A->>V: Summary of every detail
  A->>V: Are you happy for me to send this?
  alt Yes
    A->>A: Store the enquiry
    A->>T: Email with rating, details and conversation
    A->>V: Thank you, reference 5E-XXXXXX
  else Email could not be sent
    A->>V: Recorded. Please also email us with this reference
  else Nothing could be saved
    A->>V: Apology and the email address
  else No
    A->>V: Nothing has been sent
  end
```
