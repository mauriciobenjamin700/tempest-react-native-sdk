export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export { formatCpf } from './cpf';
export { formatPhoneBR } from './phone';
export { formatCep } from './cep';
