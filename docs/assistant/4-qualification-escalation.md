# 4. Lead qualification and escalation

## What is asked, and when

Details are asked one at a time, and never twice. Anything the visitor has already mentioned is skipped, so someone who writes a full brief in one message is asked only for what is missing.

| Situation | Details, in order |
|---|---|
| Campaign, price or proposal | Service, objective, market, timing, budget, name, company, email, phone |
| Meeting | Service, objective, timing, name, company, email, phone |
| Call back | Name, phone, email, company |
| Wants a person, complaint, existing client | Name, company, email, phone |
| Partnership or supplier | Name, company, email, phone |

Exact lists are in `content/assistant/config.json` under `journeys`. Only **name and email** are required to send. Everything else can be skipped, and a visitor who does not wish to give those two is thanked and left with the email address.

## Rating for the sales team

Visitors never see this. It appears in the email subject so the team can prioritise.

| Signal | Points |
|---|---|
| Budget figure | 25 |
| Timing | 20 |
| Service, objective, company, company email address, phone | 10 each |
| Market | 5 |

**Hot** is 70 or more, **warm** is 40 to 69, **nurture** is below 40. These weights are a sensible starting point, not derived from your sales history. Review them after the first 50 or so enquiries.

## When a colleague is offered

The assistant uses this sentence, word for word:

> I'd be happy to connect you with the appropriate member of our team so they can assist you further. You can also reach us at Enquiry@5thelementmea.com.

It is used when:

- the meaning is unclear, or the question is unrelated to 5th Element;
- the answer is not published: an unlisted service, market, client, sector or staff name;
- the subject needs a person: complaints, live accounts, contracts, careers, press, partnerships;
- the visitor asks for a person.

Arabic, Chinese, Russian and Spanish use a translation of the same sentence.

## What it will never do

- Give a price, or say whether a budget is enough.
- Promise results, reply times or availability.
- Confirm a client, market or service that is not published.
- Send anything before the visitor agrees to the summary.
- Say an enquiry was delivered when it was not.
