-- FX-08: Tautological statement with trivial True proof lacking valid rejection witness
-- control_id: CA-7
-- trigger_rule_id: E-OSCAL-010
-- fixture_diagnostic_kind: no_tool_diagnostic
-- policy_engine_fired: true
--
-- This fixture represents a theorem that is trivially true (True := by trivial)
-- and produces no tool diagnostic, yet should be flagged by the policy engine
-- because a trivial True proof lacks substantive verification content.

theorem fx08_tautology_trivial : True := by trivial
