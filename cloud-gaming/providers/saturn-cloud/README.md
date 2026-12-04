# Saturn Cloud compatibility for Warworld

## Decision: development GPU only, not a free production stream provider

Saturn Cloud's official pages describe different resource types and plan limits:

- The Hosted Free plan is described as a way to try the platform; the plans page describes free GPU Jupyter access, not an always-on game host.
- The current quickstart identifies Deployments as continuously running resources and lists them as Hosted Pro and Enterprise resources.
- The Deployments guide says a deployment is continuously running, and therefore keeps using resources and incurring expenses. It exposes an HTTP application on port 8000 and requires binding to `0.0.0.0`.

Official references:
- [Hosted plans](https://saturncloud.io/plans/hosted/)
- [Quickstart and resource types](https://saturncloud.io/docs/user-guide/getting-started/quickstart/)
- [Deployments](https://saturncloud.io/docs/user-guide/how-to/resources/deployments/)

The public marketing page may advertise a monthly free compute allowance, but that is not proof that a persistent GPU deployment, public WebRTC media path, or continuous game hosting is included. Do not design Warworld around an assumed free always-on Saturn endpoint and do not add a payment method.

## What could be tested there

If a parent/guardian sets up an eligible account and the free GPU notebook is actually available, it may be useful for short, manual experiments such as checking NVIDIA runtime compatibility or benchmarking a standalone encoder. A notebook session is not registered as a Warworld provider automatically.

## Requirements before Saturn could become a real provider

A real adapter would need all of the following, verified in the account and tested end-to-end:

1. A GPU runtime permitted by the active plan for the entire game session.
2. A persistent, publicly reachable HTTPS/WSS control endpoint.
3. A working GPU game-capture and hardware-encoding runtime.
4. A WebRTC media path with usable ICE/STUN/TURN connectivity.
5. Trusted start/stop runner programs that implement the [GPU Host Agent contract](../../gpu-host-agent/README.md).
6. A verified Supabase player identity and short-lived per-session signaling credentials.

Until every requirement is met, Saturn must remain disabled in `WARWORLD_GPU_PROVIDERS`. The existing browser WebGL game remains the fallback.
