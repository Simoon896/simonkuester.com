---
number: 1
title: "Midnight Blizzard and the old test account"
summary: "In January 2024 Microsoft found that a group it calls Midnight Blizzard had got into an old test account with a password spray. The account had no MFA, and an old test app it led to had enough access to reach Microsoft's corporate email."
parts:
  - title: "What happened"
    summary: "The incident from start to finish, from Microsoft's own reports."
  - title: "Would my tenant have the same weak spots?"
    summary: "A test tenant set up the same way, and read-only checks for each weak spot."
  - title: "The fix"
    summary: "What closes each one, and the same checks coming back clean."
  - title: "How you'd notice"
    summary: "The logs each step leaves behind, and an alert built on them."
colours: ["#FFE14A", "#C6F56B", "#74EFD6", "#7ADDF6"]
draft: true
announce: false
---

Microsoft's security team detected the attack on January 12, 2024. Its [guidance for responders](https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/), published two weeks later, describes how it worked.

The way in was a password spray against a legacy test account that had no MFA. From there the attackers found an old test OAuth app with elevated access to Microsoft's corporate environment, and used it to give apps of their own a role that allows access to mailboxes.
