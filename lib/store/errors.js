// A rule was broken in a way the person can understand and fix. `kind` is for code, `message` is for them.
export class StoreError extends Error {
  constructor(kind, message, extra = {}) {
    super(message);
    this.kind = kind;
    Object.assign(this, extra);
  }
}
