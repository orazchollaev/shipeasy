/** An expected, user-facing failure. The CLI prints the message without a stack trace. */
export class ShipeasyError extends Error {
  readonly exitCode: number;

  constructor(message: string, exitCode = 1, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ShipeasyError';
    this.exitCode = exitCode;
  }
}
