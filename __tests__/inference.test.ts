import { decodeTarget, DecodeParams } from '../lib/onnxInference';

jest.mock('onnxruntime-react-native');
jest.mock('expo-file-system');
jest.mock('expo-asset');
jest.mock('expo-image-manipulator');

describe('ONNX Inference Decode Logic', () => {
    describe('decodeTarget', () => {
        it('correctly unstandardizes a continuous target (no log1p)', () => {
            const params: DecodeParams = {
                type: 'continuous',
                log1p: false,
                mean: 64.0,
                std: 6.5,
            };

            // rawValue * 6.5 + 64.0
            expect(decodeTarget(0, params)).toBeCloseTo(64.0);
            expect(decodeTarget(1, params)).toBeCloseTo(70.5);
            expect(decodeTarget(-1, params)).toBeCloseTo(57.5);
        });

        it('correctly unstandardizes and reverses log1p for count targets', () => {
            const params: DecodeParams = {
                type: 'count',
                log1p: true,
                mean: 2.0, // approx Math.log1p(6) ≈ 1.94, let's just use 2.0 for simpler math
                std: 1.0,
            };

            // value = rawValue * std + mean
            // result = expm1(value)

            // raw = 0 -> value = 2.0 -> exp(2) - 1 ≈ 7.39 - 1 = 6.39
            expect(decodeTarget(0, params)).toBeCloseTo(Math.expm1(2.0));

            // raw = 1 -> value = 3.0 -> exp(3) - 1 ≈ 20.08 - 1 = 19.08
            expect(decodeTarget(1, params)).toBeCloseTo(Math.expm1(3.0));
        });

        it('clamps negative outputs to zero for count targets', () => {
            const params: DecodeParams = {
                type: 'count',
                log1p: false,
                mean: -10,
                std: 1.0,
            };

            // raw = 0 -> value = -10
            // Instead of returning -10, it should clamp to 0
            expect(decodeTarget(0, params)).toBe(0);
        });
    });
});
