# auresslabs.com

**@auress:** when the owner's message contains `@auress` or speaks to "Auress", hand the whole task to the `auress` subagent (`.claude/agents/auress.md`) and relay its result. Auress looks after this website and its apps, and follows the house rules in that file.

**@auressam:** when the owner's message contains `@auressam` or speaks to "AuressAM", hand the whole task to the `auressam` subagent (`.claude/agents/auressam.md`) and relay its result. AuressAM is the account manager: leads, outreach, clients, renewals and selling the apps. Note that `@auressam` also contains `@auress`; route it to AuressAM, not Auress.

Pushing to `main` deploys the live site. Show the owner the change before you push to `main`.
