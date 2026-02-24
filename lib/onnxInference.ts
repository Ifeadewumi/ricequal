import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as jpeg from 'jpeg-js';
import { RawMetrics } from './classification';
import modelMetadata from '../assets/models/model_metadata.json';

// Rice type selector — maps to model's comment_vocabulary
export type RiceType = 'Paddy' | 'White' | 'Brown';

const RICE_TYPE_INDEX: Record<RiceType, number> = {
    Paddy: modelMetadata.comment_vocabulary.Paddy,
    White: modelMetadata.comment_vocabulary.White,
    Brown: modelMetadata.comment_vocabulary.Brown,
};

// Model asset requires — Metro needs static require() calls
const MODEL_ASSETS: Record<string, { model: number; data: number }> = {
    'model1.onnx': {
        model: require('../assets/models/model1.onnx'),
        data: require('../assets/models/model1.onnx.data'),
    },
    'model2.onnx': {
        model: require('../assets/models/model2.onnx'),
        data: require('../assets/models/model2.onnx.data'),
    },
    'model3.onnx': {
        model: require('../assets/models/model3.onnx'),
        data: require('../assets/models/model3.onnx.data'),
    },
    'model4.onnx': {
        model: require('../assets/models/model4.onnx'),
        data: require('../assets/models/model4.onnx.data'),
    },
};

const MODEL_CACHE_DIR = `${FileSystem.documentDirectory}onnx_models/`;

// --- Step 1: Model cache ---

async function ensureModelCached(filename: string): Promise<string> {
    const modelPath = `${MODEL_CACHE_DIR}${filename}`;
    const dataFilename = `${filename}.data`;
    const dataPath = `${MODEL_CACHE_DIR}${dataFilename}`;

    const modelInfo = await FileSystem.getInfoAsync(modelPath);
    if (modelInfo.exists) {
        return modelPath;
    }

    await FileSystem.makeDirectoryAsync(MODEL_CACHE_DIR, { intermediates: true });

    // Copy .onnx file
    const modelAsset = Asset.fromModule(MODEL_ASSETS[filename].model);
    await modelAsset.downloadAsync();
    await FileSystem.copyAsync({ from: modelAsset.localUri!, to: modelPath });

    // Copy .onnx.data file (external data)
    const dataAsset = Asset.fromModule(MODEL_ASSETS[filename].data);
    await dataAsset.downloadAsync();
    await FileSystem.copyAsync({ from: dataAsset.localUri!, to: dataPath });

    return modelPath;
}

// --- Step 2: Image decode ---

async function loadImageAsRGB(imageUri: string, width: number, height: number): Promise<Uint8Array> {
    // Resize to model input size and convert to JPEG
    const manipulated = await manipulateAsync(
        imageUri,
        [{ resize: { width, height } }],
        { format: SaveFormat.JPEG, compress: 1.0 }
    );

    // Read as base64 and decode JPEG to raw RGBA pixels
    const base64Data = await FileSystem.readAsStringAsync(manipulated.uri, {
        encoding: FileSystem.EncodingType.Base64,
    });

    const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
    const jpegData = jpeg.decode(buffer, { useTArray: true });

    // Extract RGB (skip alpha channel)
    const rgb = new Uint8Array(width * height * 3);
    for (let i = 0; i < width * height; i++) {
        rgb[i * 3] = jpegData.data[i * 4];       // R
        rgb[i * 3 + 1] = jpegData.data[i * 4 + 1]; // G
        rgb[i * 3 + 2] = jpegData.data[i * 4 + 2]; // B
    }
    return rgb;
}

// --- Step 3: Float32 normalization (CHW layout) ---

function normalizeToFloat32CHW(rgb: Uint8Array, width: number, height: number): Float32Array {
    const mean = modelMetadata.preprocessing.mean;
    const std = modelMetadata.preprocessing.std;
    const maxPixel = modelMetadata.preprocessing.max_pixel_value;

    const tensor = new Float32Array(3 * width * height);
    const channelSize = width * height;

    for (let i = 0; i < channelSize; i++) {
        // CHW layout: all R values, then all G values, then all B values
        tensor[i] = (rgb[i * 3] / maxPixel - mean[0]) / std[0];                    // R
        tensor[channelSize + i] = (rgb[i * 3 + 1] / maxPixel - mean[1]) / std[1];  // G
        tensor[2 * channelSize + i] = (rgb[i * 3 + 2] / maxPixel - mean[2]) / std[2]; // B
    }

    return tensor;
}

// --- Step 4: Decode target values ---

export interface DecodeParams {
    type: string;
    log1p: boolean;
    mean: number;
    std: number;
}

export function decodeTarget(rawValue: number, params: DecodeParams): number {
    // Unstandardize: raw * std + mean
    let value = rawValue * params.std + params.mean;

    // For count-type targets: apply expm1 (inverse of log1p)
    if (params.log1p) {
        value = Math.expm1(value);
    }

    return Math.max(0, value); // Counts can't be negative
}

// --- Step 5: Run inference ---

export async function runOnnxInference(
    imageUri: string,
    riceType: RiceType = 'White'
): Promise<RawMetrics> {
    const commentIdx = RICE_TYPE_INDEX[riceType];
    const width = 1024;
    const height = 1024;

    // Load and preprocess image
    const rgb = await loadImageAsRGB(imageUri, width, height);
    const imageTensor = normalizeToFloat32CHW(rgb, width, height);

    // Prepare input tensors
    const imageInput = new Tensor('float32', imageTensor, [1, 3, height, width]);
    const commentInput = new Tensor('int64', BigInt64Array.from([BigInt(commentIdx)]), [1]);

    // Collect all target outputs
    const outputs: Record<string, number> = {};

    // Run each model sequentially to prevent memory pressure on low-end devices
    for (const modelSpec of modelMetadata.models) {
        const modelPath = await ensureModelCached(modelSpec.filename);
        const session = await InferenceSession.create(modelPath);

        try {
            const result = await session.run({
                image: imageInput,
                comment_idx: commentInput,
            });

            // Extract output values — model outputs a single tensor with columns matching targets
            const outputTensor = Object.values(result)[0];
            const outputData = outputTensor.data as Float32Array;

            modelSpec.targets.forEach((targetName: string, idx: number) => {
                const decode = (modelSpec.decode as unknown as Record<string, DecodeParams>)[targetName];
                outputs[targetName] = decodeTarget(outputData[idx], decode);
            });
        } finally {
            // Explicitly release the session to free memory
            // session.release?.();
        }
    }

    // Map model outputs to RawMetrics
    const totalGrains = Math.round(outputs['Count'] || 0);
    const brokenGrains = Math.round(outputs['Broken_Count'] || 0);
    const longGrains = Math.round(outputs['Long_Count'] || 0);
    const mediumGrains = Math.round(outputs['Medium_Count'] || 0);
    const blackCount = Math.round(outputs['Black_Count'] || 0);
    const chalkyCount = Math.round(outputs['Chalky_Count'] || 0);
    const redCount = Math.round(outputs['Red_Count'] || 0);
    const yellowCount = Math.round(outputs['Yellow_Count'] || 0);
    const greenCount = Math.round(outputs['Green_Count'] || 0);

    // Convert counts to percentages (safe division)
    const safeDenom = Math.max(totalGrains, 1);

    return {
        totalGrains,
        brokenGrains,
        longGrains,
        mediumGrains,
        blackPct: parseFloat(((blackCount / safeDenom) * 100).toFixed(1)),
        chalkyPct: parseFloat(((chalkyCount / safeDenom) * 100).toFixed(1)),
        redPct: parseFloat(((redCount / safeDenom) * 100).toFixed(1)),
        yellowPct: parseFloat(((yellowCount / safeDenom) * 100).toFixed(1)),
        greenPct: parseFloat(((greenCount / safeDenom) * 100).toFixed(1)),
        avgLength: parseFloat((outputs['WK_Length_Average'] || 0).toFixed(2)),
        avgWidth: parseFloat((outputs['WK_Width_Average'] || 0).toFixed(2)),
        lwr: parseFloat((outputs['WK_LW_Ratio_Average'] || 0).toFixed(2)),
        cielabL: parseFloat((outputs['Average_L'] || 0).toFixed(1)),
        cielabA: parseFloat((outputs['Average_a'] || 0).toFixed(1)),
        cielabB: parseFloat((outputs['Average_b'] || 0).toFixed(1)),
    };
}
