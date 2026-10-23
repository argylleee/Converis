# Omega Integration Gate — Read Before Coding Agent Integration

## Why this exists
The supplied track screenshots explicitly say: “Use Omega’s native orchestration and persistent memory.” They do not provide a concrete SDK, endpoint, authentication scheme, or code example. Do not guess these details.

## Required verified capabilities
Before committing to the stack, verify in the participant environment or official docs:
1. How to create/configure and invoke an Omega agent.
2. How the agent plans and executes tools (native orchestration/agent loop).
3. How to register or expose custom tools.
4. How to use persistent memory and retrieve it in a separate session.
5. How to inspect execution traces/events for the demo.
6. Authentication, secrets management, quotas, and failure behavior.
7. Whether Omega can call external HTTP APIs directly or requires a tool wrapper.

## Evidence to record
Put confirmed details in `VERIFIED_OMEGA_NOTES.md`:
- Official documentation URL or supplied local file
- SDK/package and version, if any
- Minimal working invocation
- Tool registration method
- Memory write/read method and scope
- New-session semantics
- Trace visibility
- Known limits and fallback

Do not record secrets or tokens.

## Architecture requirement
Omega owns:
- Research plan and decision loop
- Calling the literature search/retrieval tools
- Deciding whether to search further or stop
- Synthesis and evidence-gap reasoning
- Persistent memory write/read and follow-up behavior

Your application may own:
- UI and rendering
- Input validation
- A literature-provider adapter exposed as an Omega-callable tool
- Schema validation and citation/source checks
- Download/export formatting

## Adapter boundary
Create a provider-neutral interface in application code, such as:
- `runResearch(question, options)`: invoke the documented Omega agent.
- `searchLiterature(query, filters)`: retrieve public records.
- `fetchPublication(identifier)`: retrieve available metadata/abstract/full text.
- `saveInvestigationMemory(record)`: call native Omega memory.
- `loadInvestigationMemory(queryOrId)`: call native Omega memory.

These are application-level interface names, not claims about Omega SDK methods. Map them to the actual documented API.

## Mock policy
A mock adapter is permitted for local UI development only. It must:
- Be explicitly named and labelled as mock/sample.
- Never be presented as live Omega execution.
- Never be the only demonstrated path for the final submission.
- Be replaceable by the verified adapter without rewriting the UI.

## Blocker protocol
If the available Omega interface cannot support a required feature:
1. Record the exact blocker and evidence.
2. Ask organizers or use their documented recommended interface.
3. Do not silently substitute another agent runtime.
4. Do not claim the requirement is met until actual behavior is demonstrated.

## Smoke test
- Invoke an Omega agent with a trivial prompt.
- Register and execute one harmless tool.
- Observe a real execution event/trace.
- Write a harmless memory item.
- Start a new session.
- Retrieve the memory and show the retrieval event.
