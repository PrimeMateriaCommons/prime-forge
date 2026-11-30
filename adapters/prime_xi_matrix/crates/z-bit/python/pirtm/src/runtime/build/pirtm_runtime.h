#ifndef PIRTM_RUNTIME_H
#define PIRTM_RUNTIME_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* Opaque state handle */
typedef void* pirtm_state_t;

/* State creation/destruction */
pirtm_state_t pirtm_state_new(
    int32_t state_dim,
    double epsilon,
    const double* gain_matrix_data,
    int32_t gain_matrix_size
);
void pirtm_state_free(pirtm_state_t state);

/* State access */
int pirtm_get_state(pirtm_state_t state, double* output_vec, int32_t output_size);
int pirtm_set_state(pirtm_state_t state, const double* input_vec, int32_t input_size);

/* Execution */
double pirtm_step(pirtm_state_t state);
int pirtm_run(pirtm_state_t state, int32_t num_steps);

/* Witness validation */
int pirtm_verify_witness(pirtm_state_t state, const char* expected_hash);

/* Metadata access */
int32_t pirtm_get_dimension(pirtm_state_t state);
double pirtm_get_epsilon(pirtm_state_t state);

#ifdef __cplusplus
}
#endif

#endif // PIRTM_RUNTIME_H
