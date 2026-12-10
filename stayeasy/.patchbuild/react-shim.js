const R = () => globalThis.__trpReact
const w = (k) => (...a) => R()[k](...a)
export const useState = w('useState'), useEffect = w('useEffect'), useRef = w('useRef'), useMemo = w('useMemo'), useCallback = w('useCallback'), useContext = w('useContext'), useLayoutEffect = w('useLayoutEffect'), forwardRef = w('forwardRef'), createElement = w('createElement'), memo = w('memo'), createContext = w('createContext'), cloneElement = w('cloneElement'), isValidElement = w('isValidElement')
export const Fragment = Symbol.for('react.fragment')
export default new Proxy({}, { get: (_, k) => R()[k] })
