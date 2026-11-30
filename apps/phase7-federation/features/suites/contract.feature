Feature: contract

  Phase 7 federation boundary verdicts. The authoritative model is
  app/src/Phase7.lex.tex. It judges a 35-symbol projection of a versioned,
  content-addressed federation package: nine evidence statuses, twenty-five
  package facts, a readability bit and a malformed bit. It never crosses a pin
  itself, and it never lets a producer judge its own package.

  @AC7-00 @build
  Scenario: Every artifact has a pin-boundary row and a named re-check
    Given the model in app/src/Phase7.lex.tex
    When prism-code check has Lean's kernel prove Phase7Federation.Phase7.verdictUsesSelector, verdictCodesAreExhaustive and pinDriftIsNotPortability
    Then the package verdict is the selector applied to its six flags
    And every selector output is at most six, so the verdict has seven closed codes
    And a re-used verdict after pin drift is always a falsification

  @AC7-01 @build
  Scenario: A re-check is executable and receipts do not transfer trust silently
    Given the recheckExecutable, silentTrustTransfer and blindRecheck facts
    When prism-code check proves Phase7Federation.Phase7.silentTrustTransferIsFalsified and blindRecheckIsFalsified
    Then a producer receipt accepted without a consumer re-check is always falsified
    And a blind re-check against an unknown producer cone is always falsified

  @AC7-02 @build
  Scenario: A consumer witness is distinct and every item is witnessed for a witnessed crossing
    Given all nine evidence statuses and the allEvidenceWitnessed fact
    When prism-code check proves Phase7Federation.Phase7.witnessedClaimNeedsAllWitnessed and witnessedVerdictNeedsAllWitnessed
    Then no witnessed crossing is issued unless every evidence item is witnessed
    And the witness is distinct from the producer receipt

  @AC7-03 @build
  Scenario: Receipt trust is declared and a receipt is not a kernel theorem
    Given the receiptTrust status and the receiptAsProof fact
    When prism-code check proves Phase7Federation.Phase7.receiptAsProofIsFalsified and absentEvidenceIsFalsified
    Then a receipt cited as a kernel theorem is always falsified
    And an absent receipt-trust declaration is always falsified

  @AC7-04 @build
  Scenario: The license boundary is mapped and impassable steps are declared
    Given the license status, licenseImpassable and impassableDeclared facts
    When prism-code check proves Phase7Federation.Phase7.licenseImpassableUndeclaredIsFalsified and impassableIsRefused
    Then an undeclared impassable step is always falsified
    And a declared impassable step is answered license impassable, not crossed

  @AC7-05 @build
  Scenario: Revocation reaches other pins and replay is bounded
    Given the revocation status and the revocationDeclared and replayBounded facts
    When prism-code check proves Phase7Federation.Phase7.revocationIslandIsFalsified and replayWindowIsBounded
    Then a revocation island is always falsified
    And an unbounded replay window is always falsified

  @AC7-06 @build
  Scenario: Transparency-log presence or absence is explicit
    Given the transparency status and transparencyDeclared fact
    When prism-code check proves Phase7Federation.Phase7.hiddenTransparencyAbsenceIsFalsified
    Then a hidden absence of public auditability is always falsified

  @AC7-07 @build
  Scenario: Two explained cross-pin verdicts and no premature federation
    Given the crossPin status, crossPinTwo and crossPinExplained facts
    When prism-code check proves Phase7Federation.Phase7.prematureFederationIsFalsified and witnessedVerdictIsSound
    Then a crossing claimed on an unwitnessed Phase 6 is always falsified
    And a witnessed crossing never hides an impassable or unwitnessed precondition

  @AC7-08 @build
  Scenario: The verdict is deterministic and independent of the consumer tag
    Given a package and an arbitrary consumer tag
    When prism-code check proves Phase7Federation.Phase7.verdictIsDeterministic and federationIsSafe
    Then the same package receives the same verdict from every consumer
    And the consumer tag never changes the verdict

  @P7-FORMAT @build
  Scenario: The accepted request is exactly thirty-five symbols in range
    Given an input request as bytes
    When prism-code check proves Phase7Federation.Phase7.acceptsExactlyThirtyFiveBytes
    Then it is accepted exactly when its length is thirty-five
    And every accepted digit is zero, one or two

  @P7-R-UNREADABLE @build @rejects
  Scenario: An unreadable projection is refused
    Given a package whose readable fact is zero
    When the verdict app answers the projection
    Then the response is phase7 unreadable
    And prism-code build replays the generated unrecognized-format vector

  @P7-R-MALFORMED @build @rejects
  Scenario: A malformed package is refused
    Given a package whose malformed fact is one
    When the verdict app answers the projection
    Then the response is phase7 malformed
    And prism-code build replays the generated malformed-digest vector

  @P7-R-ABSENT @build @rejects
  Scenario: A package with absent evidence is refused
    Given a projection with an absent evidence digit
    When the verdict app answers the projection
    Then the response is phase7 absent
    And prism-code build replays the generated absent-pin-map vector

  @P7-R-FAILED @build @rejects
  Scenario: A falsified package is refused
    Given a projection with a blind re-check or another falsifier
    When the verdict app answers the projection
    Then the response is phase7 failed
    And prism-code build replays the generated blind-recheck vector

  @P7-R-IMPASSE @build @rejects
  Scenario: A declared impassable license boundary is not crossed
    Given a projection whose licenseImpassable and impassableDeclared facts are both one
    When the verdict app answers the projection
    Then the response is license impassable
    And prism-code build replays the generated license-impassable vector

  @P7-R-INVALID @build @rejects
  Scenario: A malformed request is refused
    Given a request of five digits
    When the verdict app answers the request
    Then the response is invalid request
    And prism-code build replays the five-digit rejection vector
