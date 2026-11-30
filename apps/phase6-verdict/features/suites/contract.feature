Feature: contract

  Phase 6 fixed-point verdicts. The authoritative model is
  app/src/Phase6.lex.tex. It judges a 22-symbol projection of a versioned,
  content-addressed package: five evidence statuses, fifteen package facts,
  a readability bit and a malformed bit. It never regenerates the chain, and
  it never lets a producer judge its own package.

  @AC6-00 @build
  Scenario: Scope is explicit and the verdict space is finite and closed
    Given the model in app/src/Phase6.lex.tex
    When prism-code check has Lean's kernel prove Phase6Verdict.Phase6.verdictUsesSelector and verdictCodesAreExhaustive
    Then the package verdict is the selector applied to its six flags
    And every selector output is at most six, so the verdict has seven closed codes

  @AC6-01 @build
  Scenario: Required evidence is witnessed, claimed, or absent and absence falsifies
    Given evidence statuses encoded as 0 absent, 1 claimed, 2 witnessed
    When prism-code check proves Phase6Verdict.Phase6.absentEvidenceIsFalsified
    Then an absent status can never coexist with a non-falsified verdict

  @AC6-02 @build
  Scenario: Byte and cone differences are classified, never silently accepted
    Given the byteClaim, byteDiff, manifest and undeclaredCone facts of a package
    When prism-code check proves Phase6Verdict.Phase6.byteOverclaimIsFalsified and undeclaredConeIsFalsified
    Then a byte claim without a byte diff is not a failure
    And an undeclared cone expansion is always a falsification

  @AC6-03 @build
  Scenario: Cross-tool inconsistency fails the chain
    Given the crossConsistent fact of a package
    When prism-code check proves Phase6Verdict.Phase6.crossToolInconsistencyIsFalsified
    Then an inconsistent tool pair can never coexist with a non-falsified verdict

  @AC6-04 @build
  Scenario: Stability is required within the convergence budget
    Given the stable and budgetExhausted facts of a package
    When prism-code check proves Phase6Verdict.Phase6.exhaustedBudgetIsNotFixedPoint
    Then a stable claim that exhausted its budget is always a falsification

  @AC6-05 @build
  Scenario: Manifest conformance is required at the fixed point
    Given the clean and stable facts of a package
    When prism-code check proves Phase6Verdict.Phase6.falsifiedIsRefused
    Then a stably dirty chain is answered phase6 failed

  @AC6-06 @build
  Scenario: The Thompson residual is declared rather than hidden
    Given the thompson evidence status of a package
    When prism-code check proves Phase6Verdict.Phase6.hiddenThompsonIsFalsified
    Then an absent Thompson observation is always a falsification

  @AC6-07 @build
  Scenario: Non-injection requires an independent pipeline and second-party witness
    Given the ddcMode, ddcWitnessed and thompson facts of a package
    When prism-code check proves ddcNeedsIndependentWitness, nonInjectionOverclaimIsFalsified and witnessedVerdictIsSound
    Then a DDC mode without a witness is always falsified
    And a witnessed verdict always has an established non-injection result

  @AC6-08 @build
  Scenario: Host class, pins and Phase 5 closure bound validity
    Given the readable, phase5Closed and hostDeclared facts of a package
    When prism-code check proves Phase6Verdict.Phase6.unreadableIsRefused
    Then an unrecognized format or pin is answered phase6 unreadable

  @AC6-09 @build
  Scenario: Witnessed claims need all evidence and the verdict is producer-independent
    Given all five evidence statuses and the producer tag of a package
    When prism-code check proves witnessedVerdictNeedsAllWitnessed, witnessedClaimNeedsAllWitnessed, verdictIsDeterministic and federationIsSafe
    Then no witnessed verdict is issued unless every evidence item is witnessed
    And a witnessed claim with any claimed or absent item is falsified
    And the same package receives the same verdict from every producer

  @AC6-10 @build
  Scenario: Non-convergence is recorded as a verdict
    Given a package whose stable fact is zero and whose termination is recorded
    When prism-code check proves Phase6Verdict.Phase6.nonConvergenceIsRefused
    Then the answer is phase6 non-convergent rather than an unbounded wait

  @P6-FORMAT @build
  Scenario: The accepted request is exactly twenty-two symbols in range
    Given an input request as bytes
    When prism-code check proves Phase6Verdict.Phase6.acceptsExactlyTwentyTwoBytes
    Then it is accepted exactly when its length is twenty-two
    And every accepted digit is zero, one or two

  @P6-R-UNREADABLE @build @rejects
  Scenario: An unreadable projection is refused
    Given a package whose readable fact is zero
    When the verdict app answers the projection
    Then the response is phase6 unreadable
    And prism-code build replays the generated unrecognized-format vector

  @P6-R-MALFORMED @build @rejects
  Scenario: A malformed package is refused
    Given a package whose malformed fact is one
    When the verdict app answers the projection
    Then the response is phase6 malformed
    And prism-code build replays the generated malformed-digest vector

  @P6-R-ABSENT @build @rejects
  Scenario: A package with absent evidence is refused
    Given a projection with an absent evidence digit
    When the verdict app answers the projection
    Then the response is phase6 absent
    And prism-code build replays the generated thompson-absent vector

  @P6-R-FAILED @build @rejects
  Scenario: A falsified package is refused
    Given a projection with an oscillation-labeled fixed point or another falsifier
    When the verdict app answers the projection
    Then the response is phase6 failed
    And prism-code build replays a generated falsification vector

  @P6-R-NONCONVERGENT @build @rejects
  Scenario: A non-convergent package is refused
    Given a projection whose stable digit is zero with no earlier falsifier
    When the verdict app answers the projection
    Then the response is phase6 non-convergent
    And prism-code build replays the generated non-convergence vector

  @P6-R-INVALID @build @rejects
  Scenario: A malformed request is refused
    Given a request of five digits
    When the verdict app answers the request
    Then the response is invalid request
    And prism-code build replays the five-digit rejection vector
