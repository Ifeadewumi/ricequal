jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('onnxruntime-react-native', () => ({
    InferenceSession: {
        create: jest.fn(),
    },
    Tensor: jest.fn(),
}));

jest.mock('expo-file-system', () => ({
    documentDirectory: 'file:///documentDirectory/',
    cacheDirectory: 'file:///cacheDirectory/',
    EncodingType: { UTF8: 'utf8', Base64: 'base64' },
    getInfoAsync: jest.fn(),
    makeDirectoryAsync: jest.fn(),
    copyAsync: jest.fn(),
    readAsStringAsync: jest.fn(),
    writeAsStringAsync: jest.fn(),
}));

jest.mock('expo-asset', () => ({
    Asset: {
        fromModule: jest.fn().mockReturnValue({
            downloadAsync: jest.fn(),
            localUri: 'file:///localUri'
        })
    }
}));

jest.mock('expo-image-manipulator', () => ({
    manipulateAsync: jest.fn(),
    SaveFormat: { JPEG: 'jpeg', PNG: 'png' }
}));

jest.mock('expo-crypto', () => ({
    randomUUID: jest.fn(() => 'test-uuid-1234')
}));

jest.mock('react-native', () => ({
    Platform: {
        OS: 'ios',
        select: jest.fn(objs => objs.ios || objs.default),
    },
    Share: {
        share: jest.fn().mockResolvedValue({ action: 'sharedAction' }),
    },
}));
