---
title: security
group: Documents
category: Security
---

# Security Policy

## Supported Versions

The SES package and associated Endo packages are still undergoing development and security review, and all
users are encouraged to use the latest version available. Security fixes will
be made for the most recent branch only.

## Coordinated Vulnerability Disclosure of Security Bugs

SES stands for fearless cooperation, and strong security requires strong collaboration with security researchers. If you believe that you have found a security sensitive bug that should not be disclosed until a fix has been made available, we encourage you to report it privately. This policy covers HardenedJS (the `ses` package) and every other Endo package.

### How to report

Send your report by email to the Endo security disclosure group, a Google Group.
To keep the address away from harvesters, it is not written out here, but it is easy to put together:

* The name is the phrase "endo security disclosure", in lowercase, with a hyphen in place of each space.
* The domain is `googlegroups.com`.
* Join the two with an at sign.

Please do not report security sensitive bugs in public GitHub issues, pull requests, or discussions.

### What to expect

* It is important to be able to provide steps that reproduce the issue and demonstrate its impact with a Proof of Concept example in an initial bug report. Before reporting a bug, a reporter may want to have another trusted individual reproduce the issue.

* A bug reporter can expect acknowledgment of a potential vulnerability reported by email within one business day of submitting a report. If an acknowledgement of an issue is not received within this time frame, especially during a weekend or holiday period, please reach out again.
  * The Endo maintainers are primarily located in the San Francisco Bay Area with business hours in [Pacific Time](https://www.timeanddate.com/worldclock/usa/san-francisco).

* For the safety and security of those who depend on the code, bug reporters should avoid publicly sharing the details of a security bug on Twitter, Discord, Telegram, or in public GitHub issues during the coordination process.

* Once a vulnerability report has been received and triaged:
  * Endo maintainers will confirm whether it is valid, and will provide updates to the reporter on validity of the report.
  * It may take up to 72 hours for an issue to be validated, especially if reported during holidays or on weekends.

* When the Endo maintainers have verified an issue, remediation steps and patch release timeline information will be shared with the reporter.
  * Complexity, severity, impact, and likelihood of exploitation are all vital factors that determine the amount of time required to remediate an issue and distribute a software patch.
  * If an issue is Critical or High Severity, Endo maintainers will release a security advisory to notify impacted parties to prepare for an emergency patch.
  * While the current industry standard for vulnerability coordination resolution is 90 days, Endo maintainers will strive to release a patch as quickly as possible.

When a bug patch is included in a software release, the Endo maintainers will:

* Confirm the version and date of the software release with the reporter.
* Provide information about the security issue that the software release resolves.
* Credit the bug reporter for discovery by adding thanks in release notes, securing a CVE designation, or adding the researcher’s name to a Hall of Fame.
