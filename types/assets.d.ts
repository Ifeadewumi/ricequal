// Allow Metro asset requires for ONNX model files
declare module '*.onnx' {
    const value: number;
    export default value;
}

declare module '*.data' {
    const value: number;
    export default value;
}
