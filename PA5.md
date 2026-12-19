# PA5 · LeeTKOB

## Deployment

- [Azure Korea HTTPS](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/) · [Health](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/api/health) · [Version](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/api/version).
- [Deploy, verify and roll back on Azure](docs/pa5-release.md).
- Release SHA and walkthrough recording are pending. Record the walkthrough on the public deployment after pushing the tag `pa5`.
- The private `ACCESS.md` in the submission ZIP carries the marking accounts. Keep this file outside the deployed checkout.

## Product behavior

The walkthrough uses two students and two different deductions to exercise both appeal decisions. Consult [FAQ-02–03](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-02) for the counted submission and server-side deadline, [FAQ-08](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-08) for visibility, and [FAQ-12–14](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-12) for Publish and appeals.

## Observability

The SLO is 95% of submissions receiving a judge result within 60 seconds. The dashboard, alert history, production cost and incident evidence will be linked here after the observability PR is integrated and checked on Azure.

## Load test

Build from the repository root. Put `BASE_URL`, `LOAD_LAB_ID`, `LOAD_ACCOUNTS_JSON` and `LOAD_TA_JSON` in the private `load.env` supplied for marking. The two JSON values contain student credentials and the TA credentials for the dedicated test lab.

```bash
docker build -f load/Dockerfile -t leetkob-load:pa5 .
docker run --rm --env-file /path/to/private/load.env leetkob-load:pa5
```

The container starts 80 submissions from distinct student accounts after login and reads results using the lab's TA account. See [load test evidence](load/RESULT.md) and the [provisioning instructions](docs/pa5-release.md#prepare-the-synthetic-load-lab).
