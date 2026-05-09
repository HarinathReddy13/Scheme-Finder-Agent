function normalizeValue(value) {
  if (!value || typeof value !== "string") {
    return "";
  }

  return value.trim().toLowerCase();
}

function matchesList(userValue, eligibleValues = []) {
  if (!eligibleValues.length) {
    return true;
  }

  const normalizedEligible = eligibleValues.map(normalizeValue);

  if (
    normalizedEligible.includes("all") ||
    normalizedEligible.includes("any") ||
    normalizedEligible.includes("pan-india")
  ) {
    return true;
  }

  if (!userValue) {
    return false;
  }

  return normalizedEligible.includes(normalizeValue(userValue));
}

export function filterEligibleSchemes(userAttributes, retrievedSchemes) {
  return retrievedSchemes
    .map((entry) => {
      const eligibility = entry.scheme.eligibility;
      const eligibilityMatched = [];

      const income = Number(userAttributes.income);
      const maxIncome = Number(eligibility.max_income);
      const hasIncome = Number.isFinite(income);
      const incomeMatches = !hasIncome || income <= maxIncome;
      if (incomeMatches) {
        eligibilityMatched.push(`income <= ${maxIncome}`);
      }

      const categoryMatches = matchesList(
        userAttributes.category,
        eligibility.category,
      );
      if (categoryMatches) {
        eligibilityMatched.push(`category match: ${userAttributes.category || "any"}`);
      }

      const occupationMatches = matchesList(
        userAttributes.occupation,
        eligibility.occupation,
      );
      if (occupationMatches) {
        eligibilityMatched.push(
          `occupation match: ${userAttributes.occupation || "any"}`,
        );
      }

      const stateMatches = matchesList(userAttributes.state, eligibility.state);
      if (stateMatches) {
        eligibilityMatched.push(`state match: ${userAttributes.state || "all"}`);
      }

      const isEligible =
        incomeMatches && categoryMatches && occupationMatches && stateMatches;

      return {
        ...entry,
        isEligible,
        eligibilityMatched,
      };
    })
    .filter((entry) => entry.isEligible);
}
