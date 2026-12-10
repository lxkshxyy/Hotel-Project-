const J = () => globalThis.__trpJsx
export const jsx = (...a) => J().jsx(...a), jsxs = (...a) => J().jsxs(...a)
export const Fragment = Symbol.for('react.fragment')
