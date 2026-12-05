# Opportunity Ranking

## Purpose

Capture the adopted opportunity ranking contract for Punya.

## Requirements

### Requirement: RANK-01

The domain SHALL rank eligible candidates by Merit Projection where available and by Merit Rate otherwise, with the Activity-specific guidance and evidence returned by the ranking functions.

#### Scenario: An eligible variant has a larger projected payout

- **WHEN** an eligible variant has a larger projected payout
- **THEN** the ranked output orders by the applicable estimate.

[Evidence](../../../packages/domain/src/rank-site-opportunities.test.ts)
