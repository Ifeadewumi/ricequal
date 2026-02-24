module.exports = {
    __esModule: true,
    documentDirectory: 'file:///documentDirectory/',
    cacheDirectory: 'file:///cacheDirectory/',
    EncodingType: { UTF8: 'utf8', Base64: 'base64' },
    getInfoAsync: jest.fn(),
    makeDirectoryAsync: jest.fn(),
    copyAsync: jest.fn(),
    readAsStringAsync: jest.fn(),
    writeAsStringAsync: jest.fn(),
};
