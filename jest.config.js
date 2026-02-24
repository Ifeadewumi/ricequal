module.exports = {
    preset: "ts-jest",
    testEnvironment: "node",
    setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
        "^expo-file-system$": "<rootDir>/__mocks__/expo-file-system.js",
        "^expo-file-system/legacy$": "<rootDir>/__mocks__/expo-file-system.js",
        "^expo-asset$": "<rootDir>/__mocks__/expo-asset.js",
        "^expo-image-manipulator$": "<rootDir>/__mocks__/expo-image-manipulator.js",
        "^expo-sharing$": "<rootDir>/__mocks__/expo-sharing.js",
        "^expo-crypto$": "<rootDir>/__mocks__/expo-crypto.js",
        "^onnxruntime-react-native$": "<rootDir>/__mocks__/onnxruntime-react-native.js",
        "^@react-native-async-storage/async-storage$": "<rootDir>/__mocks__/@react-native-async-storage/async-storage.js",
        "\\.onnx$": "<rootDir>/__mocks__/fileMock.js",
        "\\.onnx\\.data$": "<rootDir>/__mocks__/fileMock.js"
    },
    transformIgnorePatterns: [
        "node_modules/(?!(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)"
    ],
    transform: {
        "^.+\\.(js|jsx|ts|tsx)$": "ts-jest"
    }
};
