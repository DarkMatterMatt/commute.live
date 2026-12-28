/// <reference types="vite/client" />

// fix error TS7026: "JSX element implicitly has type 'any'
// because no interface 'JSX.IntrinsicElements' exists."
declare namespace JSX {
    interface IntrinsicElements {
        div: any;
        img: any;
        path: any;
        span: any;
        svg: any;
    }
}

type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
type RequiredBy<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;
