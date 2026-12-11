permit (
    principal == PRIME::Workflow::"pirtm-verification",
    action == PRIME::Action::"authorize",
    resource == PRIME::Evidence::"pirtm"
) when {
    principal.leanPassed == true &&
    principal.kaniPassed == true &&
    principal.commitMatched == true &&
    principal.evidenceLogged == true
};
