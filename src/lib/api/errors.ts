/** Application error carrying an API code and optional field details. */
export class AppError extends Error {
  readonly fields?: Record<string, string>;
  readonly meta?: Record<string, unknown>;

  constructor(
    readonly code: string,
    message: string,
    extra?: { fields?: Record<string, string>; meta?: Record<string, unknown> },
  ) {
    super(message);
    this.fields = extra?.fields;
    this.meta = extra?.meta;
  }
}
