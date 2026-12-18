export type ErrorSupplier<ThrownError extends Error = Error> =
  | ThrownError
  | (() => ThrownError);

function resolveSuppliedError<ThrownError extends Error>(
  errorOrFactory: ErrorSupplier<ThrownError>,
): ThrownError {
  return typeof errorOrFactory === "function"
    ? errorOrFactory()
    : errorOrFactory;
}

export function throwWhen<ThrownError extends Error = Error>(
  condition: true,
  errorOrFactory: ErrorSupplier<ThrownError>,
): never;
export function throwWhen<ThrownError extends Error = Error>(
  condition: boolean,
  errorOrFactory: ErrorSupplier<ThrownError>,
): void;
export function throwWhen<ThrownError extends Error = Error>(
  condition: boolean,
  errorOrFactory: ErrorSupplier<ThrownError>,
): void {
  if (condition) {
    throw resolveSuppliedError(errorOrFactory);
  }
}

export function throwUnless<ThrownError extends Error = Error>(
  condition: unknown,
  errorOrFactory: ErrorSupplier<ThrownError>,
): asserts condition {
  if (!condition) {
    throw resolveSuppliedError(errorOrFactory);
  }
}
