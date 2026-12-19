# PA5 follow-up evidence

The checks below address the PA3 and PA4 feedback on CI and the sandbox. The submitted release and public load evidence are tied to tag `pa5` at `e40bd85`. [PA5 release](https://github.com/AWAD-26-27/awad-leetkob/releases/tag/pa5)

## Required live evaluation

Every pull request to `main` creates the `eval-gate` job without depending on a repository variable. Fork pull requests stop at the repository check before checkout or model access. The same-repository job uses the existing CI secret, `gemini-3.5-flash-lite`, the existing call budgets, and the original scorer and thresholds. A missing credential fails the live command before it can create evaluation output. [Workflow](../.github/workflows/pa4-live-eval.yml) · [GitHub guidance on skipped required jobs](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks#handling-skipped-but-required-checks)

Compare held-out and dev results separately. The instructor's PA4 held-out run reported one wrongful deduction, 47.7% recall and 41.0% `unsure`. The dev run on the PA5 integration PR had 97.3% recall, zero wrongful deductions and 0% `unsure`. The custom run had 100% recall, zero wrongful deductions and 0% `unsure`. The PA5 integration artifact records 57 successful model responses with request IDs and one HTTP `503` that recovered on retry. The separate Azure load lab recorded provider request IDs for all 80 successful calls. [PA5 integration eval](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50484029892#artifacts) · [Azure load report](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/RESULT.md)

## Sandbox checks

Run `CI=true node --test --test-reporter=spec test/sandbox.test.js` after building the sandbox image. CI fails early if Docker is unavailable. The suite runs every fixture through the same compile and execute path used by the worker. [Test suite](../test/sandbox.test.js)

| Fixture | Evidence |
| --- | --- |
| Network | The fixture establishes a UDP association to loopback and verifies the kernel rejects route selection for a documentation-only address. UDP `connect` performs the route check without sending a datagram. It also checks that the namespace has only loopback. |
| PID limit | A finite set of waiting threads reaches the 64-task cgroup limit. The test verifies kernel refusal, the number of live tasks and an increase in the cgroup limit-event counter, then joins the threads. Linux applies this limit to processes and threads. |
| Credentials | Synthetic `GEMINI_API_KEY` and `API_KEY` canaries are present on the test host. The container configuration and the C++ program both check that these names are absent inside the sandbox. |

## Review effort and release evidence

The PA4 contract fixture produces 12 `pass` verdicts. The rounded-up 10% sample requires two manual reviews, saving 10 reviews in this fixture. Each of the 10 unsampled verdicts could still miss a violation. Every `violation` and `unsure` is reviewed, and Publish is the point where the student gains access to grading details. [Review policy and fixture](../PA4.md#where-we-stop-it) · [Publish contract](contract/publish.md)

For the existing PA5 release, lab 22 records 80 final verdicts, zero lost or duplicate submissions, zero submission HTTP errors, and queue drain in 489.185 seconds. The 60-second SLO alert fired at `12:29 UTC` with 10 of 82 eligible submissions on time. The load report, trace and dashboard capture point to the same release SHA. The separate marking lab starts with 80 enrolled synthetic students and a fresh call budget. [Public load report](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/RESULT.md) · [Trace and alert artifact](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/azure-load-ops.json)
