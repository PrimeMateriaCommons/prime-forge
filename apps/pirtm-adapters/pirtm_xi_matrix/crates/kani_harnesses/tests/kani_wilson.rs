// @kani
#[cfg(kani)]
#[kani::proof]
#[kani::unwind(128)]
fn verify_wilsons_theorem_bound() {
    let n: u32 = kani::any();
    kani::assume(n >= 2 && n <= 64);

    // 1. Primality check (trial division)
    let mut is_prime = true;
    let mut d = 2;
    while d * d <= n {
        if n % d == 0 {
            is_prime = false;
            break;
        }
        d += 1;
    }
    if n < 2 {
        is_prime = false;
    }

    // 2. Compute (n - 1)! % n using u64 to prevent overflow
    let mut fact: u64 = 1;
    let modulus = n as u64;
    for i in 1..(n as u64) {
        fact = (fact * i) % modulus;
    }

    // 3. Wilson's bidirectional property check
    if is_prime {
        // (n - 1)! ≡ n - 1 (mod n), which is equivalent to -1 mod n
        let expected_residue = if n == 2 { 1 } else { (n as u64) - 1 };
        kani::assert(fact == expected_residue, "Wilson's theorem: Prime implies factorial congruence -1 mod n");
    } else if n != 4 {
        // Composite exception for n=4 where 3! = 6 ≡ 2 mod 4 (not 0 mod n directly for small composites, 
        // except when composite has divisors whose product allows cancellation, specifically n > 4 gives 0 mod n except p^2 cases).
        // For general composites n > 4 (non-prime squares like 4 checked separately):
        if n > 4 {
            // For composite n > 4, (n-1)! is divisible by n (hence 0 mod n), except for n = 4.
            kani::assert(fact == 0, "Wilson's converse: Composite implies factorial congruence 0 mod n");
        }
    }
}
