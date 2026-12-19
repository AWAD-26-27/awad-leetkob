# PA5 · LeeTKOB

## Deployment

- [Azure Korea HTTPS](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/) · [Health](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/api/health) · [Version](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/api/version).
- [Deploy, verify and roll back on Azure](docs/pa5-release.md).
- [Tagged commit](https://github.com/AWAD-26-27/awad-leetkob/tree/pa5) · [Tag CI](https://github.com/AWAD-26-27/awad-leetkob/actions/workflows/ci.yml?query=branch%3Apa5+event%3Apush) · [Walkthrough recorded on the public deployment after tagging](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/walkthrough.mp4).
- The private `ACCESS.md` in the submission ZIP carries the marking accounts. Keep this file outside the deployed checkout.

## Product behavior

The walkthrough uses two students and two different deductions to exercise both appeal decisions. Consult [FAQ-02–03](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-02) for the counted submission and server-side deadline, [FAQ-08](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-08) for visibility, and [FAQ-12–14](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-12) for Publish and appeals.

## Observability

The SLO is 95% of submissions receiving a judge result within 60 seconds. The dashboard lists the last 15 one-minute samples and flags two populated windows in a row below 95%. The marking account can use [the read-only dashboard](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/ops) to look up a trace by submission ID. See the [alert calculation and examples](docs/pa5-ops.md#slo-and-staging-drill), [load results](load/RESULT.md) and [incident post-mortem](docs/postmortem/2026-11-30-resource-lifetime.md).

## Load test

Build from the repository root. Put `BASE_URL`, `LOAD_LAB_ID`, `LOAD_ACCOUNTS_JSON` and `LOAD_TA_JSON` in the private `load.env` supplied for marking. The two JSON values contain student credentials and the TA credentials for the dedicated test lab.

```bash
docker build -f load/Dockerfile -t leetkob-load:pa5 .
docker run --rm --env-file /path/to/private/load.env leetkob-load:pa5
```

The container starts 80 submissions from distinct student accounts after login and reads results using the lab's TA account. See [load test evidence](load/RESULT.md) and the [provisioning instructions](docs/pa5-release.md#prepare-the-synthetic-load-lab).
