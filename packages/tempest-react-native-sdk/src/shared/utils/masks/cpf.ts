import { formatCPF } from '../../../services/utils/format';

/**
 * Applies the Brazilian CPF mask `000.000.000-00`, progressively for partial
 * input. Same function as `formatCPF`.
 *
 * @deprecated Use `formatCPF` (from `tempest-react-native-sdk/utils` or
 * `tempest-react-native-sdk/forms`), the web SDK name; this alias is kept for
 * source compatibility.
 *
 * @param value - Raw digits or a partially masked string.
 * @returns The masked CPF.
 */
export const formatCpf: (value: string) => string = formatCPF;
