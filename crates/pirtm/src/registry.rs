use std::collections::HashMap;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

/// Deterministic next-prime generator starting from 2.
pub fn is_prime(n: u64) -> bool {
    if n < 2 {
        return false;
    }
    if n == 2 || n == 3 {
        return true;
    }
    if n % 2 == 0 || n % 3 == 0 {
        return false;
    }
    let mut i = 5u64;
    while i.saturating_mul(i) <= n {
        if n % i == 0 || n % (i + 2) == 0 {
            return false;
        }
        i += 6;
    }
    true
}

/// Computes the smallest prime strictly greater than `n`.
pub fn next_prime(n: u64) -> u64 {
    let mut candidate = n + 1;
    while !is_prime(candidate) {
        candidate += 1;
    }
    candidate
}

/// Dynamic first-occurrence prime registry (Fix B1).
///
/// Deterministically maps variable names to sequential unique prime numbers.
/// By default, variable primes start at 19 (primes 2..=17 are reserved for operators and base constants).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PrimeRegistry {
    name_to_prime: HashMap<String, u64>,
    prime_to_name: HashMap<u64, String>,
    order: Vec<(String, u64)>,
    next_prime_candidate: u64,
}

impl Default for PrimeRegistry {
    fn default() -> Self {
        Self::new()
    }
}

impl PrimeRegistry {
    /// Creates a new prime registry starting at prime 19.
    pub fn new() -> Self {
        Self::with_start_prime(19)
    }

    /// Creates a new prime registry starting at the specified prime.
    pub fn with_start_prime(start: u64) -> Self {
        let actual_start = if is_prime(start) {
            start
        } else {
            next_prime(start)
        };
        Self {
            name_to_prime: HashMap::new(),
            prime_to_name: HashMap::new(),
            order: Vec::new(),
            next_prime_candidate: actual_start,
        }
    }

    /// Resolves a variable name to its unique assigned prime.
    /// If seen for the first time, assigns the next available prime and advances the candidate.
    pub fn resolve(&mut self, name: &str) -> u64 {
        if let Some(&p) = self.name_to_prime.get(name) {
            return p;
        }
        let assigned = self.next_prime_candidate;
        self.next_prime_candidate = next_prime(assigned);
        self.name_to_prime.insert(name.to_string(), assigned);
        self.prime_to_name.insert(assigned, name.to_string());
        self.order.push((name.to_string(), assigned));
        assigned
    }

    /// Looks up the prime assigned to `name`, if already resolved.
    pub fn get(&self, name: &str) -> Option<u64> {
        self.name_to_prime.get(name).copied()
    }

    /// Returns the variable name assigned to `prime`, if any.
    pub fn name_of(&self, prime: u64) -> Option<&str> {
        self.prime_to_name.get(&prime).map(|s| s.as_str())
    }

    /// Checks if `name` is already registered.
    pub fn contains(&self, name: &str) -> bool {
        self.name_to_prime.contains_key(name)
    }

    /// Returns the entries in their exact order of resolution.
    pub fn entries(&self) -> &[(String, u64)] {
        &self.order
    }

    /// Returns the number of registered variables.
    pub fn len(&self) -> usize {
        self.order.len()
    }

    /// Checks if the registry is empty.
    pub fn is_empty(&self) -> bool {
        self.order.is_empty()
    }
}

impl Serialize for PrimeRegistry {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        self.order.serialize(serializer)
    }
}

impl<'de> Deserialize<'de> for PrimeRegistry {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: Deserializer<'de>,
    {
        let entries = Vec::<(String, u64)>::deserialize(deserializer)?;
        let mut reg = Self::new();
        for (name, prime) in entries {
            reg.name_to_prime.insert(name.clone(), prime);
            reg.prime_to_name.insert(prime, name.clone());
            reg.order.push((name, prime));
            if prime >= reg.next_prime_candidate {
                reg.next_prime_candidate = next_prime(prime);
            }
        }
        Ok(reg)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_prime_generation() {
        assert!(is_prime(2));
        assert!(is_prime(3));
        assert!(is_prime(19));
        assert!(!is_prime(1));
        assert!(!is_prime(4));
        assert_eq!(next_prime(19), 23);
        assert_eq!(next_prime(23), 29);
        assert_eq!(next_prime(29), 31);
    }

    #[test]
    fn test_resolve_and_determinism() {
        let mut reg = PrimeRegistry::new();
        assert_eq!(reg.resolve("x"), 19);
        assert_eq!(reg.resolve("y"), 23);
        assert_eq!(reg.resolve("x"), 19); // Idempotent
        assert_eq!(reg.resolve("z"), 29);
        assert_eq!(reg.resolve("y"), 23);

        assert_eq!(reg.len(), 3);
        assert_eq!(
            reg.entries(),
            &[
                ("x".to_string(), 19),
                ("y".to_string(), 23),
                ("z".to_string(), 29),
            ]
        );
    }

    #[test]
    fn test_primes_unique() {
        let mut reg = PrimeRegistry::new();
        let p1 = reg.resolve("a");
        let p2 = reg.resolve("b");
        let p3 = reg.resolve("c");
        assert_ne!(p1, p2);
        assert_ne!(p2, p3);
        assert_ne!(p1, p3);
    }
}
