---
title: "What happened"
date: 2026-12-16
summary: "The incident moment by moment, from Microsoft's own reports: what was weak, what was missed, and where it showed up."
case: 1
part: 1
draft: true
diagram: "midnight-blizzard"
before:
  title: "Two tenants, as they stood"
  plain: "On the left, an old test tenant. On the right, the corporate one, where staff accounts and mail live. A dashed line marks access that was already there. Colour marks what's exposed, and at the start that's nothing."
moments:
  - when: "late November 2023"
    title: "An old test account with no MFA"
    plain: "An old test account in a non-production tenant had no MFA. A password spray found its password, and that was enough to sign in."
    facts:
      - { term: "What it was", text: "A user account in a legacy, non-production test tenant" }
      - { term: "Weak setting", text: "No MFA, so a password on its own was enough" }
      - { term: "Not published", text: "The account's name, its role, or why it had no MFA" }
      - { term: "Part 2 checks", text: "`MFA-1` `MFA-2`" }
    quote: "“…a legacy, non-production test tenant account that did not have multifactor authentication (MFA) enabled.”"
    sources: ["S2", "S1"]
  - title: "Why nothing tripped"
    plain: "The guesses came a few at a time, from a wide spread of ordinary home internet addresses. Lockouts that count failures, and lists of bad addresses, had nothing to catch."
    facts:
      - { term: "Volume lockout", text: "Too few failed sign-ins per account to trigger a block" }
      - { term: "Address lists", text: "The traffic came through residential proxy networks, so known-bad addresses were no help" }
      - { term: "Part 2 checks", text: "None. Microsoft points to Entra ID Protection here, which needs a paid licence" }
    sources: ["S2"]
  - title: "An old test app that still had access"
    plain: "An old test application was still there, and it had elevated access to Microsoft's real corporate environment."
    facts:
      - { term: "What it was", text: "A legacy test OAuth application" }
      - { term: "Weak setting", text: "Elevated access that reached out of the test tenant and into the corporate one" }
      - { term: "Not published", text: "What that access was, or how a test app came to have it" }
      - { term: "Part 2 checks", text: "`APP-1` `APP-2`" }
    sources: ["S2"]
  - title: "New apps, and a new user to approve them"
    plain: "More OAuth applications were created. A new user account in the corporate environment granted consent to them."
    facts:
      - { term: "What appeared", text: "Additional OAuth applications and one new user account" }
      - { term: "My reading", text: "Two settings decide this in any tenant: who can register apps, and who can consent to them" }
      - { term: "Not published", text: "How many apps, what they were called, anything about the user" }
      - { term: "Part 2 checks", text: "`REG-1` `CONS-1` `CONS-2`" }
    sources: ["S2"]
  - title: "A role that opens mailboxes"
    plain: "The old test app was used to give the new apps one Exchange Online role. That role is what lets an app into mailboxes."
    facts:
      - { term: "The role", text: "`full_access_as_app`, in Office 365 Exchange Online" }
      - { term: "What it allows", text: "Access to mailboxes" }
      - { term: "Weak setting", text: "An old test app was able to hand out a role like this" }
      - { term: "Part 2 checks", text: "`APP-1` `ROLE-1`" }
    sources: ["S2"]
  - title: "What was reached"
    plain: "Emails and attachments were taken from a very small percentage of corporate accounts, including senior leaders and people in security and legal."
    facts:
      - { term: "Whose mail", text: "Senior leadership, and staff in cybersecurity, legal and other functions" }
      - { term: "How much", text: "A very small percentage of corporate email accounts. No number is published" }
      - { term: "Part 2 checks", text: "None. A free test tenant has no mailboxes" }
    sources: ["S1", "S4"]
  - when: "12 January 2024"
    title: "Found in the mail-access logs"
    plain: "Microsoft's security team found it by reviewing Exchange Web Services activity and its audit logs. Access to the mailboxes was removed around 13 January."
    facts:
      - { term: "Where it showed", text: "Exchange Web Services (EWS) activity and audit logging" }
      - { term: "How long", text: "About seven weeks from the start to the day it was found. That's my arithmetic from the two dates" }
      - { term: "Not published", text: "What exactly led to the detection, or what happened to the test account and app afterwards" }
      - { term: "Part 4 looks at", text: "The audit log, and an alert on it" }
    sources: ["S2", "S1", "S4"]
sources:
  - key: "S1"
    name: "Microsoft Security Response Center, 19 January 2024"
    href: "https://www.microsoft.com/en-us/msrc/blog/2024/01/microsoft-actions-following-attack-by-nation-state-actor-midnight-blizzard"
  - key: "S2"
    name: "Microsoft Threat Intelligence, 25 January 2024"
    href: "https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/"
  - key: "S4"
    name: "Microsoft Form 8-K, filed 19 January 2024"
    href: "https://www.sec.gov/Archives/edgar/data/789019/000119312524011295/d708866d8k.htm"
note: "The layout is an illustration built from Microsoft's own description, not a map of its systems. Counts of accounts, apps and mailboxes aren't published, so the numbers drawn here mean nothing."
---

## After it was found

On 19 January 2024 Microsoft [disclosed it](https://www.microsoft.com/en-us/msrc/blog/2024/01/microsoft-actions-following-attack-by-nation-state-actor-midnight-blizzard). It said the attack wasn't the result of a vulnerability in its products or services, and promised to bring its own legacy systems up to current security standards, even where that disrupts existing processes.

On 25 January it [told defenders what to check](https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/): how much privilege every identity and application really has, which applications can reach all mailboxes, and how well accounts hold up against password sprays. That list is where the rest of this case starts.

On 8 March it [said it wasn't over](https://www.microsoft.com/en-us/msrc/blog/2024/03/update-on-microsoft-actions-following-attack-by-nation-state-actor-midnight-blizzard). Secrets found in the stolen mail were being used to try to reach source code repositories and internal systems, and in February password sprays had been up as much as tenfold on January.

In April, CISA [ordered US federal agencies](https://www.cisa.gov/news-events/directives/ed-24-02-mitigating-significant-risk-nation-state-compromise-microsoft-corporate-email-system-closed) that might be affected to reset exposed credentials, switch off applications they no longer used, and review their sign-in and account activity logs.

In May, Microsoft [reported](https://www.microsoft.com/en-us/security/blog/2024/05/03/security-above-all-else-expanding-microsofts-secure-future-initiative/) MFA switched on automatically across more than a million of its own tenants, test and demo tenants included, and 730,000 old apps removed. It presents both as progress on its Secure Future Initiative, which it says draws on what it learned from this incident.
