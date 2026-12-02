# AutonomaZ AI — Shared AI Platform Engineering

AutonomaZ AI can serve as a product and experience layer over reusable enterprise AI platform capabilities maintained in the Enterprise Meta Factory.

Canonical references: [AI Platform Engineering blueprint](https://github.com/rvijayagopalan-dev/enterprise-meta-factory/blob/main/docs/ai-platform-engineering/README.md) · [Interactive explorer](https://github.com/rvijayagopalan-dev/enterprise-meta-factory/blob/main/docs/demos/ai-platform-engineering-explorer.html).

## Platform integration responsibilities
- [ ] Present a unified catalog of factory products and platform services.
- [ ] Link product onboarding to identity, tenant and authorization services.
- [ ] Reuse model gateway and approved model catalog.
- [ ] Reuse knowledge ingestion, RAG and GraphRAG services.
- [ ] Reuse agent registry, runtime, MCP tool catalog and policy controls.
- [ ] Provide shared evaluation, observability and AgentOps views.
- [ ] Surface governance status, approvals, risk tier and evidence links.
- [ ] Surface budgets, usage, unit economics and service health.
- [ ] Provide reusable developer templates and golden-path workflows.

## Architecture boundary
AutonomaZ AI is an experience/product integration layer. It should not become a parallel implementation of identity, model serving, retrieval, agent runtime, governance or observability where those are shared platform services. Each integration must use documented, versioned APIs and preserve tenant context.

The blueprint and interactive explorer are design references; integration status must be tracked separately with implementation and operational evidence.
