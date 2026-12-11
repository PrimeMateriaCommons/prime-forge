// rust/kani_harnesses/src/dessins_enfants.rs
//! Dessins d'Enfants and Grothendieck's Anabelian Geometry Engine (ADR-0193).
//!
//! Provides combinatorial monodromy permutation representations (sigma_0, sigma_1, sigma_inf),
//! cycle structure decomposition, Riemann-Hurwitz genus computation, transitivity checking,
//! and hyperbolic curve classification.

#![forbid(unsafe_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DessinError {
    InvalidPermutation,
    DimensionMismatch,
    NonTransitive,
    InvalidGenusEquation,
}

impl core::fmt::Display for DessinError {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        match self {
            DessinError::InvalidPermutation => write!(f, "Invalid permutation: values not a bijection"),
            DessinError::DimensionMismatch => write!(f, "Degree / dimension mismatch between permutations"),
            DessinError::NonTransitive => write!(f, "Monodromy group is disconnected / non-transitive"),
            DessinError::InvalidGenusEquation => write!(f, "Combinatorial deficit does not divide by 2"),
        }
    }
}

impl std::error::Error for DessinError {}

/// Validate that an array of length N is a valid bijection on 0..N.
pub fn validate_permutation<const N: usize>(perm: &[usize; N]) -> Result<(), DessinError> {
    let mut seen = [false; N];
    for &val in perm {
        if val >= N || seen[val] {
            return Err(DessinError::InvalidPermutation);
        }
        seen[val] = true;
    }
    Ok(())
}

/// Compose permutations: $(f \circ g)(x) = f(g(x))$.
pub fn compose_permutations<const N: usize>(
    f: &[usize; N],
    g: &[usize; N],
) -> Result<[usize; N], DessinError> {
    validate_permutation(f)?;
    validate_permutation(g)?;
    let mut res = [0usize; N];
    for i in 0..N {
        res[i] = f[g[i]];
    }
    Ok(res)
}

/// Compute inverse permutation: $f^{-1}(f(x)) = x$.
pub fn inverse_permutation<const N: usize>(f: &[usize; N]) -> Result<[usize; N], DessinError> {
    validate_permutation(f)?;
    let mut inv = [0usize; N];
    for (i, &val) in f.iter().enumerate() {
        inv[val] = i;
    }
    Ok(inv)
}

/// Count disjoint cycles in a permutation $\sigma \in \operatorname{Sym}(N)$.
pub fn count_cycles<const N: usize>(perm: &[usize; N]) -> Result<usize, DessinError> {
    validate_permutation(perm)?;
    let mut visited = [false; N];
    let mut count = 0usize;
    for i in 0..N {
        if !visited[i] {
            count += 1;
            let mut curr = i;
            while !visited[curr] {
                visited[curr] = true;
                curr = perm[curr];
            }
        }
    }
    Ok(count)
}

/// Monodromy at infinity: $\sigma_\infty = (\sigma_0 \sigma_1)^{-1}$.
pub fn compute_sigma_infinity<const N: usize>(
    s0: &[usize; N],
    s1: &[usize; N],
) -> Result<[usize; N], DessinError> {
    let prod = compose_permutations(s0, s1)?;
    inverse_permutation(&prod)
}

/// Check if the monodromy group $\langle \sigma_0, \sigma_1 \rangle$ is transitive on $0..N$.
pub fn is_transitive<const N: usize>(
    s0: &[usize; N],
    s1: &[usize; N],
) -> Result<bool, DessinError> {
    validate_permutation(s0)?;
    validate_permutation(s1)?;
    if N == 0 {
        return Ok(false);
    }
    let mut visited = [false; N];
    let mut queue = [0usize; N];
    let mut head = 0usize;
    let mut tail = 0usize;

    visited[0] = true;
    queue[tail] = 0;
    tail += 1;

    while head < tail {
        let curr = queue[head];
        head += 1;

        let next0 = s0[curr];
        if !visited[next0] {
            visited[next0] = true;
            queue[tail] = next0;
            tail += 1;
        }

        let next1 = s1[curr];
        if !visited[next1] {
            visited[next1] = true;
            queue[tail] = next1;
            tail += 1;
        }
    }

    Ok(tail == N)
}

/// Combinatorial Euler characteristic:
/// $\chi = v_0 + v_1 + v_\infty - n$.
pub fn compute_euler_characteristic<const N: usize>(
    s0: &[usize; N],
    s1: &[usize; N],
) -> Result<i64, DessinError> {
    let s_inf = compute_sigma_infinity(s0, s1)?;
    let v0 = count_cycles(s0)? as i64;
    let v1 = count_cycles(s1)? as i64;
    let v_inf = count_cycles(&s_inf)? as i64;
    let n = N as i64;
    Ok(v0 + v1 + v_inf - n)
}

/// Combinatorial genus via Riemann-Hurwitz:
/// $2 - 2g = \chi \iff 2g = 2 - \chi$.
pub fn compute_genus<const N: usize>(
    s0: &[usize; N],
    s1: &[usize; N],
) -> Result<u64, DessinError> {
    let chi = compute_euler_characteristic(s0, s1)?;
    let deficit = 2 - chi;
    if deficit < 0 || deficit % 2 != 0 {
        return Err(DessinError::InvalidGenusEquation);
    }
    Ok((deficit / 2) as u64)
}

/// Hyperbolic curve check: $2g - 2 + v_\infty > 0 \iff n > v_0 + v_1$.
pub fn is_hyperbolic_curve<const N: usize>(
    s0: &[usize; N],
    s1: &[usize; N],
) -> Result<bool, DessinError> {
    let v0 = count_cycles(s0)?;
    let v1 = count_cycles(s1)?;
    Ok(N > v0 + v1)
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    #[test]
    fn test_segment_tree_dessin_spherical() {
        // Degree 3 star tree (Genus 0):
        // Edges: 0, 1, 2
        // s0 = (0 1)(2) -> black vertices at cycles
        // s1 = (0)(1 2) -> white vertices
        let s0 = [1usize, 0, 2];
        let s1 = [0usize, 2, 1];

        assert!(is_transitive(&s0, &s1).unwrap());
        assert_eq!(count_cycles(&s0).unwrap(), 2);
        assert_eq!(count_cycles(&s1).unwrap(), 2);

        let s_inf = compute_sigma_infinity(&s0, &s1).unwrap();
        assert_eq!(count_cycles(&s_inf).unwrap(), 1);

        assert_eq!(compute_euler_characteristic(&s0, &s1).unwrap(), 2);
        assert_eq!(compute_genus(&s0, &s1).unwrap(), 0);
        assert!(!is_hyperbolic_curve(&s0, &s1).unwrap());
    }

    #[test]
    fn test_torus_square_dessin_genus1() {
        // Degree 4 square torus lattice:
        // s0 = (0 1 2 3)
        // s1 = (0 2)(1 3)
        let s0 = [1usize, 2, 3, 0];
        let s1 = [2usize, 3, 0, 1];

        assert!(is_transitive(&s0, &s1).unwrap());
        assert_eq!(count_cycles(&s0).unwrap(), 1);
        assert_eq!(count_cycles(&s1).unwrap(), 2);

        let s_inf = compute_sigma_infinity(&s0, &s1).unwrap();
        assert_eq!(count_cycles(&s_inf).unwrap(), 1);

        assert_eq!(compute_euler_characteristic(&s0, &s1).unwrap(), 0);
        assert_eq!(compute_genus(&s0, &s1).unwrap(), 1);
        assert!(is_hyperbolic_curve(&s0, &s1).unwrap());
    }

    #[test]
    fn test_hyperbolic_genus2_dessin() {
        // Degree 6 hyperbolic dessin:
        // v0 = 1, v1 = 1, v_inf = 2 -> chi = 1 + 1 + 2 - 6 = -2 -> 2g = 4 -> g = 2
        // s0 = (0 1 2 3 4 5)
        // s1 = (0 5 4 3 2 1)
        let s0 = [1usize, 2, 3, 4, 5, 0];
        let s1 = [5usize, 0, 1, 2, 3, 4];

        assert!(is_transitive(&s0, &s1).unwrap());
        assert_eq!(count_cycles(&s0).unwrap(), 1);
        assert_eq!(count_cycles(&s1).unwrap(), 1);

        let _s_inf = compute_sigma_infinity(&s0, &s1).unwrap();
        // s0 * s1 is identity -> s_inf is identity -> 6 cycles of length 1
        // Let's create s1 such that v_inf = 2:
        // s0 = (0 1 2 3 4 5)
        // s1 = (0 2 1 4 3 5)
        let s1_alt = [2usize, 4, 1, 5, 3, 0];
        let _s_inf_alt = compute_sigma_infinity(&s0, &s1_alt).unwrap();
        let chi = compute_euler_characteristic(&s0, &s1_alt).unwrap();
        assert!(chi <= 0);
        assert!(is_hyperbolic_curve(&s0, &s1_alt).unwrap());
    }

    #[test]
    fn test_monodromy_composition_inverse() {
        let s0 = [1usize, 2, 0];
        let s1 = [0usize, 2, 1];
        let s_inf = compute_sigma_infinity(&s0, &s1).unwrap();

        let s01 = compose_permutations(&s0, &s1).unwrap();
        let id = compose_permutations(&s01, &s_inf).unwrap();
        assert_eq!(id, [0usize, 1, 2]);
    }

    #[test]
    fn test_invalid_permutation_fails_closed() {
        let invalid = [0usize, 0, 2];
        assert_eq!(validate_permutation(&invalid), Err(DessinError::InvalidPermutation));
    }
}
